import { Request, Response } from "express";
import zernio from "../config/zernio.js";
import { User } from "../models/User.js";
import { Account } from "../models/Account.js";
import { AuthRequest } from "../middlewares/authMiddlewware.js";

const SUPPORTED_PLATFORMS = ["twitter", "linkedin", "facebook", "instagram"] as const;

// Helper to ensure user has an isolated Zernio Profile.
const getOrCreateZernioProfile = async (user: any): Promise<string> => {
    if (user.zernioProfileId) {
        return user.zernioProfileId;
    }

    try {
        const createResult = await zernio.profiles.createProfile({
            body: { name: `${user.name || user.email}'s workspace` } as any,
        });
        const created = (createResult.data as any)?.profile || createResult.data;
        const createdId = created?._id || created?.id;
        if (!createdId) {
            throw new Error("Failed to create Zernio profile — no profile ID returned");
        }

        await User.findByIdAndUpdate(user._id, { zernioProfileId: createdId });
        return createdId;
    } catch (error: any) {
        console.error("getOrCreateZernioProfile Error:", error?.message || error);
        throw error;
    }
};


// Generate OAuth authorization URL
// GET /api/oauth/:platform/url
export const generateAuthUrl = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const platform = String(req.params.platform || "").toLowerCase();
        if (!SUPPORTED_PLATFORMS.includes(platform as (typeof SUPPORTED_PLATFORMS)[number])) {
            res.status(400).json({ message: `Unsupported platform: ${platform}` });
            return;
        }

        const profileId = await getOrCreateZernioProfile(req.user);

        const clientUrl = (process.env.CLIENT_URL || req.headers.origin || "http://localhost:5173").replace(/\/+$/, "");
        const redirectUrl = `${clientUrl}/accounts`;

        const result = await zernio.connect.getConnectUrl({
            path: {platform: platform as any},
            query: {
                profileId,
                redirect_url: redirectUrl
            }
        })

        const data = result.data as any;
        console.log("getConnectUrl response:", JSON.stringify(data, null, 2))

        const authUrl = data.authUrl;
        if(!authUrl){
            throw new Error(`Zernio returned no authUrl. Full response: ${JSON.stringify(data)}`)
        }

        res.json({url: authUrl})

    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error"})
    }
}

// Sync connected accounts from Zernio into MongoDB
// GET /api/auth/sync
export const syncAccounts = async (req: AuthRequest, res: Response) : Promise<void>=>{
    try {
        const profileId = await getOrCreateZernioProfile(req.user);
        const result = await zernio.accounts.listAccounts({
            query: {profileId} as any
        })

        const data = result.data as any;
        const zernioAccounts: any[] = data?.accounts || (Array.isArray(data) ? data : []);
        const supportedPlatforms = ["twitter", "linkedin", "facebook", "instagram"];
        const syncedAccounts = [];
        const syncedZernioIds: string[] = [];

        for(const zAccount of zernioAccounts){
            const zid = zAccount._id || zAccount.id;
            if(!zid){
                console.warn("Skipping account with no ID:", zAccount);
                continue;
            }

            const rawPlatform = (zAccount.platform || zAccount.type || "").toLowerCase();
            const normalizedPlatform = supportedPlatforms.find((p)=>rawPlatform.includes(p));

            if(!normalizedPlatform){
                console.log(`Skipping unsupported platform: "${rawPlatform}"`);
                continue;
            }

            syncedZernioIds.push(zid);
            const account = await Account.findOneAndUpdate(
                {user: req.user._id, zernioAccountId: zid},
                {
                    user: req.user._id,
                    platform: normalizedPlatform,
                    handle: zAccount.username || zAccount.name || zAccount.handle || "Unknown",
                    zernioAccountId: zid,
                    status: "connected",
                    avatarUrl: zAccount.avatarUrl || zAccount.picture || zAccount.profile_image_url,
                },
                {upsert: true, returnDocument: 'after'}
            )
            syncedAccounts.push(account)
        }

        // Mark any previously connected Zernio accounts missing upstream as disconnected
        await Account.updateMany(
            {
                user: req.user._id,
                zernioAccountId: { $exists: true, $nin: syncedZernioIds },
                status: "connected",
            },
            { status: "disconnected" }
        );

        res.json(syncedAccounts)
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
}