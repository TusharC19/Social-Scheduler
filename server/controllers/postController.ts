import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middlewares/authMiddlewware.js";
import { GoogleGenAI } from "@google/genai";
import { cloudinary } from "../config/cloudinary.js";
import { Generation } from "../models/Generation.js";
import { Post } from "../models/Post.js";

const SUPPORTED_TONES = new Set(["Professional", "Creative", "Funny", "Minimalist", "Excited"]);
const SUPPORTED_PLATFORMS = new Set(["twitter", "linkedin", "facebook", "instagram"]);
const ALLOWED_CREATE_STATUSES = new Set(["draft", "scheduled"]);

const uploadBufferToCloudinary = (buffer: Buffer, folder: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder, resource_type: "image" },
            (error, result) => {
                if (error) reject(error);
                else if (!result?.secure_url) reject(new Error("Cloudinary returned no URL"));
                else resolve(result.secure_url);
            }
        );
        stream.end(buffer);
    });
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchPollinationsImageBuffer = async (url: string, headers?: Record<string, string>): Promise<Buffer> => {
    const response = await fetch(url, headers ? { headers } : undefined);
    const contentType = response.headers.get("content-type") || "";
    if (response.ok && contentType.startsWith("image/")) {
        return Buffer.from(await response.arrayBuffer());
    }

    const errBody = await response.text().catch(() => "");
    const error = new Error(`Pollinations returned ${response.status} (${contentType}): ${errBody.slice(0, 200)}`) as Error & {
        status?: number;
        retryAfterMs?: number;
    };
    error.status = response.status;
    const retryMatch = errBody.match(/Retry after (\d+)s/i);
    if (retryMatch) {
        error.retryAfterMs = (Number(retryMatch[1]) + 2) * 1000;
    }
    throw error;
};

// Helper to generate image using Pollinations.ai and upload to Cloudinary.
const generateAndUploadImage = async (prompt: string): Promise<string> => {
    const cleanPrompt = prompt.replace(/[^\w\s,.-]/gi, " ").trim().slice(0, 400);
    const encodedPrompt = encodeURIComponent(cleanPrompt);
    const seed = Math.floor(Math.random() * 10000000);

    const pollinationsKey = process.env.POLLINATIONS_API_KEY;
    const url = pollinationsKey
        ? `https://gen.pollinations.ai/image/${encodedPrompt}?width=1024&height=1024&model=flux&seed=${seed}&nologo=true`
        : `https://image.pollinations.ai/prompt/${encodedPrompt}?width=768&height=768&seed=${seed}&nologo=true`;
    const headers = pollinationsKey ? { Authorization: `Bearer ${pollinationsKey}` } : undefined;

    let imageBuffer: Buffer;
    try {
        imageBuffer = await fetchPollinationsImageBuffer(url, headers);
    } catch (err: any) {
        // Respect Pollinations free-tier cooldown (402/429/503) and retry once automatically
        if (err?.status === 402 || err?.status === 429 || err?.status === 503) {
            const waitMs = Math.min(err?.retryAfterMs || (err?.status === 503 ? 12000 : 46000), 50000);
            console.warn(`Pollinations rate/capacity limit (${err.status}), waiting ${Math.round(waitMs / 1000)}s to retry...`);
            await sleep(waitMs);
            imageBuffer = await fetchPollinationsImageBuffer(url, headers);
        } else {
            throw err;
        }
    }

    return await uploadBufferToCloudinary(imageBuffer, "ai-generations");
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
        const selectedTone = tone ? String(tone) : "Professional";
        if (!SUPPORTED_TONES.has(selectedTone)) {
            res.status(400).json({ message: `Unsupported tone: ${selectedTone}` });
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
        let imageError = "";
        if (generateImage) {
            try {
                mediaUrl = await generateAndUploadImage(imagePrompt || prompt);
            } catch (err: any) {
                imageError = err?.message || "Image generation/upload failed";
                console.error("Image generation failed:", imageError);
            }
        }

        // Save generation to DB
        const generation = await Generation.create({
            user: req.user._id,
            prompt,
            content,
            mediaUrl,
            mediaType: mediaUrl ? "image" : undefined,
            tone: selectedTone,
        });

        res.json({
            ...generation.toObject(),
            ...(imageError ? { imageError } : {}),
        });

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
        const invalidPlatforms = parsedPlatforms.filter((p) => !SUPPORTED_PLATFORMS.has(String(p)));
        if (invalidPlatforms.length > 0) {
            res.status(400).json({ message: `Unsupported platform(s): ${invalidPlatforms.join(", ")}` });
            return;
        }
        if (!scheduledFor) {
            res.status(400).json({ message: "Scheduled date/time is required" });
            return;
        }
        const parsedScheduledFor = new Date(scheduledFor);
        if (Number.isNaN(parsedScheduledFor.getTime())) {
            res.status(400).json({ message: "Invalid scheduledFor date" });
            return;
        }
        if (parsedScheduledFor.getTime() < Date.now() - 60_000) {
            res.status(400).json({ message: "Scheduled time must be in the future" });
            return;
        }
        const rawStatus = status ? String(status) : "scheduled";
        if (!ALLOWED_CREATE_STATUSES.has(rawStatus)) {
            res.status(400).json({ message: `Invalid post status: ${rawStatus}` });
            return;
        }
        const postStatus = rawStatus as "draft" | "scheduled";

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
            content: String(content).trim(),
            platforms: parsedPlatforms,
            mediaUrl,
            mediaType,
            scheduledFor: parsedScheduledFor,
            status: postStatus,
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
        if (!mongoose.isValidObjectId(req.params.id)) {
            res.status(400).json({ message: "Invalid post ID" });
            return;
        }
        const post = await Post.findOne({ _id: req.params.id, user: req.user._id });
        if (!post) {
            res.status(404).json({ message: "Post not found" });
            return;
        }
        if (post.status !== "failed") {
            res.status(400).json({ message: "Only failed posts can be retried" });
            return;
        }

        const retryDate = req.body?.scheduledFor ? new Date(req.body.scheduledFor) : new Date();
        if (Number.isNaN(retryDate.getTime())) {
            res.status(400).json({ message: "Invalid scheduledFor date" });
            return;
        }

        post.status = "scheduled";
        post.scheduledFor = retryDate;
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
        if (!mongoose.isValidObjectId(req.params.id)) {
            res.status(400).json({ message: "Invalid post ID" });
            return;
        }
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
