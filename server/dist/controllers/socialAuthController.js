import zernio from "../config/zernio.js";
import { User } from "../models/User.js";
import { Account } from "../models/Account.js";
const SUPPORTED_PLATFORMS = ["twitter", "linkedin", "facebook", "instagram"];
// Helper to ensure user has an isolated Zernio Profile.
const getOrCreateZernioProfile = async (user) => {
    if (user.zernioProfileId) {
        return user.zernioProfileId;
    }
    try {
        const createResult = await zernio.profiles.createProfile({
            body: { name: `${user.name || user.email}'s workspace` },
        });
        const created = createResult.data?.profile || createResult.data;
        const createdId = created?._id || created?.id;
        if (!createdId) {
            throw new Error("Failed to create Zernio profile — no profile ID returned");
        }
        await User.findByIdAndUpdate(user._id, { zernioProfileId: createdId });
        return createdId;
    }
    catch (error) {
        console.error("getOrCreateZernioProfile Error:", error?.message || error);
        throw error;
    }
};
// Generate OAuth authorization URL
// GET /api/oauth/:platform/url
export const generateAuthUrl = async (req, res) => {
    try {
        const platform = String(req.params.platform || "").toLowerCase();
        if (!SUPPORTED_PLATFORMS.includes(platform)) {
            res.status(400).json({ message: `Unsupported platform: ${platform}` });
            return;
        }
        const profileId = await getOrCreateZernioProfile(req.user);
        const clientUrl = (process.env.CLIENT_URL || req.headers.origin || "http://localhost:5173").replace(/\/+$/, "");
        const redirectUrl = `${clientUrl}/accounts`;
        const result = await zernio.connect.getConnectUrl({
            path: { platform: platform },
            query: {
                profileId,
                redirect_url: redirectUrl
            }
        });
        const data = result.data;
        console.log("getConnectUrl response:", JSON.stringify(data, null, 2));
        const authUrl = data.authUrl;
        if (!authUrl) {
            throw new Error(`Zernio returned no authUrl. Full response: ${JSON.stringify(data)}`);
        }
        res.json({ url: authUrl });
    }
    catch (error) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
};
// Sync connected accounts from Zernio into MongoDB
// GET /api/auth/sync
export const syncAccounts = async (req, res) => {
    try {
        const profileId = await getOrCreateZernioProfile(req.user);
        const result = await zernio.accounts.listAccounts({
            query: { profileId }
        });
        const data = result.data;
        const zernioAccounts = data?.accounts || (Array.isArray(data) ? data : []);
        const supportedPlatforms = ["twitter", "linkedin", "facebook", "instagram"];
        const syncedAccounts = [];
        const syncedZernioIds = [];
        for (const zAccount of zernioAccounts) {
            const zid = zAccount._id || zAccount.id;
            if (!zid) {
                console.warn("Skipping account with no ID:", zAccount);
                continue;
            }
            const rawPlatform = (zAccount.platform || zAccount.type || "").toLowerCase();
            const normalizedPlatform = supportedPlatforms.find((p) => rawPlatform.includes(p));
            if (!normalizedPlatform) {
                console.log(`Skipping unsupported platform: "${rawPlatform}"`);
                continue;
            }
            syncedZernioIds.push(zid);
            const account = await Account.findOneAndUpdate({ user: req.user._id, zernioAccountId: zid }, {
                user: req.user._id,
                platform: normalizedPlatform,
                handle: zAccount.username || zAccount.name || zAccount.handle || "Unknown",
                zernioAccountId: zid,
                status: "connected",
                avatarUrl: zAccount.avatarUrl || zAccount.picture || zAccount.profile_image_url,
            }, { upsert: true, returnDocument: 'after' });
            syncedAccounts.push(account);
        }
        // Mark any previously connected Zernio accounts missing upstream as disconnected
        await Account.updateMany({
            user: req.user._id,
            zernioAccountId: { $exists: true, $nin: syncedZernioIds },
            status: "connected",
        }, { status: "disconnected" });
        res.json(syncedAccounts);
    }
    catch (error) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
};
