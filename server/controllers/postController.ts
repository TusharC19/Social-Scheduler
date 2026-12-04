import { Response } from "express";
import { AuthRequest } from "../middlewares/authMiddlewware.js";
import { GoogleGenAI } from "@google/genai";
import { cloudinary } from "../config/cloudinary.js";
import { Generation } from "../models/Generation.js";
import { Post } from "../models/Post.js";

// Helper to generate image using Pollinations.ai (FLUX / SDXL) and upload to Cloudinary.
// 100% Free, no credit card or API key required, with generous unlimited usage.
const generateAndUploadImage = async (prompt: string): Promise<string> => {
    // Clean prompt to avoid URL encoding issues
    const cleanPrompt = prompt.replace(/[^\w\s,.-]/gi, " ").trim().slice(0, 400);
    const encodedPrompt = encodeURIComponent(cleanPrompt);
    const seed = Math.floor(Math.random() * 10000000);

    // Primary: FLUX model (state-of-the-art photorealistic image generation)
    const fluxUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&model=flux&seed=${seed}&nologo=true`;

    try {
        const uploadResult = await cloudinary.uploader.upload(fluxUrl, {
            folder: "ai-generations",
            resource_type: "image",
        });
        return uploadResult.secure_url;
    } catch (primaryErr: any) {
        console.warn("FLUX image generation error, falling back to standard model:", primaryErr?.message || primaryErr);
        // Fallback: standard Pollinations model
        const fallbackUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&seed=${seed}&nologo=true`;
        const fallbackResult = await cloudinary.uploader.upload(fallbackUrl, {
            folder: "ai-generations",
            resource_type: "image",
        });
        return fallbackResult.secure_url;
    }
};

// Generate post
// POST /api/posts/generate
export const generatePost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { prompt, tone, generateImage } = req.body;

        if (!prompt || !String(prompt).trim()) {
            res.status(400).json({ message: "Prompt is required" });
            return;
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            res.status(400).json({ message: "Gemini API Key is missing. Please add it to your server/.env file." });
            return;
        }

        const ai = new GoogleGenAI({ apiKey });
        const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

        // Generate Text
        const textResponse = await ai.models.generateContent({
            model,
            contents: `Generate a social media post based on this prompt: "${prompt}". 
            Tone: ${tone}. 
            Include relevant hashtags.
            Format the response as JSON with "content" and "imagePrompt" fields. 
            The "imagePrompt" should be a highly descriptive prompt for an image generator that complements the post.`,
        });

        let content = "";
        let imagePrompt = prompt;

        try {
            const rawText = textResponse.text || "";
            const jsonMatch = rawText.match(/\{[\s\S]*\}/);
            const data = jsonMatch ? JSON.parse(jsonMatch[0]) : { content: rawText, imagePrompt: prompt };
            content = data.content;
            imagePrompt = data.imagePrompt;
        } catch (e) {
            content = textResponse.text || "";
        }

        let mediaUrl = "";
        if (generateImage) {
            try {
                mediaUrl = await generateAndUploadImage(imagePrompt || prompt);
            } catch (err: any) {
                console.error("Image generation failed:", err?.message || err);
            }
        }

        // Save generation to DB
        const generation = await Generation.create({
            user: req.user._id,
            prompt,
            content,
            mediaUrl,
            mediaType: mediaUrl ? "image" : undefined,
            tone,
        });

        res.json(generation);

    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
};

// Get generations
// GET /api/posts/generations
export const getGenerations = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const generations = await Generation.find({ user: req.user._id }).sort({ createdAt: -1 });
        res.json(generations);
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
};

// Get posts
// GET /api/posts
export const getPosts = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const posts = await Post.find({ user: req.user._id }).sort({ scheduledFor: -1, createdAt: -1 });
        res.json(posts);
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
};

// Schedule post
// POST /api/posts
export const schedulePost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { content, platforms, scheduledFor, status } = req.body;

        // Parse platforms if it comes as a stringified array from FormData
        let parsedPlatforms = platforms;
        if (typeof platforms === "string") {
            try {
                parsedPlatforms = JSON.parse(platforms);
            } catch (e) {
                parsedPlatforms = platforms.split(",");
            }
        }

        if (!content || !String(content).trim()) {
            res.status(400).json({ message: "Post content is required" });
            return;
        }
        if (!Array.isArray(parsedPlatforms) || parsedPlatforms.length === 0) {
            res.status(400).json({ message: "At least one platform is required" });
            return;
        }
        if (!scheduledFor) {
            res.status(400).json({ message: "Scheduled date/time is required" });
            return;
        }

        let mediaUrl: string | undefined = req.body.mediaUrl;
        let mediaType: "image" | "video" | undefined = req.body.mediaType;

        const anyReq = req as any;
        if (anyReq.file) {
            const result = await new Promise<any>((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    { resource_type: "auto", folder: "social-scheduler" },
                    (error, result) => {
                        if (error) reject(error);
                        else resolve(result);
                    }
                );
                stream.end(anyReq.file.buffer);
            });
            mediaUrl = result.secure_url;
            mediaType = result.resource_type === "video" ? "video" : "image";
        }

        const post = await Post.create({
            user: req.user._id,
            content,
            platforms: parsedPlatforms,
            mediaUrl,
            mediaType,
            scheduledFor,
            status,
        });
        res.status(201).json(post);

    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
};

// Retry a failed post
// POST /api/posts/:id/retry
export const retryPost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const post = await Post.findOne({ _id: req.params.id, user: req.user._id });
        if (!post) {
            res.status(404).json({ message: "Post not found" });
            return;
        }
        if (post.status !== "failed") {
            res.status(400).json({ message: "Only failed posts can be retried" });
            return;
        }

        post.status = "scheduled";
        post.scheduledFor = req.body?.scheduledFor ? new Date(req.body.scheduledFor) : new Date();
        post.errorMessage = undefined;
        await post.save();

        res.json(post);
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
};

// Delete a scheduled or failed post
// DELETE /api/posts/:id
export const deletePost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const post = await Post.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!post) {
            res.status(404).json({ message: "Post not found" });
            return;
        }
        res.json({ message: "Post deleted successfully" });
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
};
