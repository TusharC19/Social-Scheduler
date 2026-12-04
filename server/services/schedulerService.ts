import cron from "node-cron";
import { Post } from "../models/Post.js";
import { Account } from "../models/Account.js";
import zernio from "../config/zernio.js";
import { ActivityLog } from "../models/ActivityLog.js";

export const initScheduler = () => {
    cron.schedule("* * * * *", async () => {
        try {
            const now = new Date();
            const postsToPublish = await Post.find({ status: "scheduled", scheduledFor: { $lte: now } });

            for (const post of postsToPublish) {
                try {
                    const accounts = await Account.find({
                        user: post.user,
                        platform: { $in: post.platforms },
                        status: "connected",
                        zernioAccountId: { $exists: true }
                    });

                    if (accounts.length === 0) {
                        const msg = "No connected Zernio accounts found for selected platforms";
                        console.log(`${msg} (post ${post._id})`);
                        post.status = "failed";
                        post.errorMessage = msg;
                        await post.save();
                        continue;
                    }
                    const zernioPlatforms = accounts.map((acc) => ({
                        platform: acc.platform as any,
                        accountId: acc.zernioAccountId!
                    }));

                    const payload = {
                        content: post.content,
                        publishNow: true,
                        ...(post.mediaUrl ? { mediaItems: [{ type: post.mediaType || "image", url: post.mediaUrl }] } : {}),
                        platforms: zernioPlatforms,
                    };

                    console.log(`Publishing post ${post._id} to Zernio with media: ${post.mediaUrl || "none"}`);

                    const response = await zernio.posts.createPost({
                        body: payload
                    });

                    const publishedPost = (response.data as any)?.post || response.data;

                    if (!publishedPost) {
                        throw new Error("Failed to get post object from Zernio response");
                    }

                    console.log(`Zernio post created: ${publishedPost._id || publishedPost.id}`);

                    post.status = "published";
                    post.errorMessage = undefined;
                    await post.save();

                    await ActivityLog.create({
                        user: post.user,
                        actionType: "POST_PUBLISHED",
                        description: `Published post to ${accounts.map((a) => a.platform).join(", ")} `,
                        relatedPost: post._id,
                    });

                } catch (err: any) {
                    const errMsg = err?.response?.data?.message || err?.message || "Failed to publish post";
                    console.error(`Failed to publish post ${post._id} :`, err?.response?.data || errMsg);
                    post.status = "failed";
                    post.errorMessage = errMsg;
                    await post.save();
                }
            }
            if (postsToPublish.length > 0) {
                console.log(`Evaluated ${postsToPublish.length} posts at ${now.toISOString()}`);
            }
        } catch (error: any) {
            console.error("Scheduler run error:", error?.message || error);
        }
    });
};
