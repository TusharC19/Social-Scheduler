import cron from "node-cron";
import { Post } from "../models/Post.js";
import { Account } from "../models/Account.js";
import zernio from "../config/zernio.js";
import { ActivityLog } from "../models/ActivityLog.js";

export const initScheduler = () => {
    cron.schedule("* * * * *", async () => {
        try {
            const now = new Date();
            const staleThreshold = new Date(now.getTime() - 10 * 60 * 1000);

            // Recover posts stranded in "processing" after an unexpected server crash/restart
            await Post.updateMany(
                { status: "processing", updatedAt: { $lte: staleThreshold } },
                { $set: { status: "scheduled" } }
            );

            const postsToPublish = await Post.find({ status: "scheduled", scheduledFor: { $lte: now } }).select("_id");

            for (const candidate of postsToPublish) {
                const claimedPost = await Post.findOneAndUpdate(
                    { _id: candidate._id, status: "scheduled" },
                    { $set: { status: "processing" } },
                    { returnDocument: "after" }
                );

                if (!claimedPost) {
                    continue;
                }

                try {
                    const accounts = await Account.find({
                        user: claimedPost.user,
                        platform: { $in: claimedPost.platforms },
                        status: "connected",
                        zernioAccountId: { $exists: true, $ne: "" },
                    });

                    const connectedPlatforms = new Set(accounts.map((a) => a.platform));
                    const missingPlatforms = claimedPost.platforms.filter((p) => !connectedPlatforms.has(p));

                    if (missingPlatforms.length > 0) {
                        const msg = `No connected Zernio account(s) found for: ${missingPlatforms.join(", ")}`;
                        console.log(`${msg} (post ${claimedPost._id})`);
                        claimedPost.status = "failed";
                        claimedPost.errorMessage = msg;
                        await claimedPost.save();
                        continue;
                    }

                    const zernioPlatforms = accounts.map((acc) => ({
                        platform: acc.platform as any,
                        accountId: acc.zernioAccountId!,
                    }));

                    const payload = {
                        content: claimedPost.content,
                        publishNow: true,
                        ...(claimedPost.mediaUrl
                            ? { mediaItems: [{ type: claimedPost.mediaType || "image", url: claimedPost.mediaUrl }] }
                            : {}),
                        platforms: zernioPlatforms,
                    };

                    console.log(`Publishing post ${claimedPost._id} to Zernio with media: ${claimedPost.mediaUrl || "none"}`);

                    const response = await zernio.posts.createPost({
                        body: payload,
                    });

                    const publishedPost = (response.data as any)?.post || response.data;

                    if (!publishedPost) {
                        throw new Error("Failed to get post object from Zernio response");
                    }

                    console.log(`Zernio post created: ${publishedPost._id || publishedPost.id}`);

                    claimedPost.status = "published";
                    claimedPost.errorMessage = undefined;
                    await claimedPost.save();

                    await ActivityLog.create({
                        user: claimedPost.user,
                        actionType: "POST_PUBLISHED",
                        description: `Published post to ${accounts.map((a) => a.platform).join(", ")} `,
                        relatedPost: claimedPost._id,
                    });
                } catch (err: any) {
                    const errMsg = err?.response?.data?.message || err?.message || "Failed to publish post";
                    console.error(`Failed to publish post ${claimedPost._id} :`, err?.response?.data || errMsg);
                    claimedPost.status = "failed";
                    claimedPost.errorMessage = errMsg;
                    await claimedPost.save();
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
