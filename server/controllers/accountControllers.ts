import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middlewares/authMiddlewware.js";
import { Account } from "../models/Account.js";
import zernio from "../config/zernio.js";

const SUPPORTED_PLATFORMS = new Set(["twitter", "linkedin", "facebook", "instagram"]);


// Get all accounts
// GET /api/accounts
export const getAccounts = async (req: AuthRequest, res: Response) : Promise<void> =>{
    try {
        const accounts = await Account.find({user: req.user._id })
        res.json(accounts)
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
}

// Add account
// POST /api/accounts
export const addAccount = async (req: AuthRequest, res: Response) : Promise<void> =>{
    try {
        const {platform, handle, avatarUrl} = req.body;
        if (!platform || !SUPPORTED_PLATFORMS.has(String(platform))) {
            res.status(400).json({ message: `Unsupported platform: ${platform}` });
            return;
        }
        if (!handle || !String(handle).trim()) {
            res.status(400).json({ message: "Account handle is required" });
            return;
        }

        const account = await Account.create({user: req.user._id, platform, handle: String(handle).trim(), avatarUrl });
        res.status(201).json(account)
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
}

// Disconnect account
// DELETE /api/accounts/:id
export const disconnectAccount = async (req: AuthRequest, res: Response) : Promise<void> =>{
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            res.status(400).json({ message: "Invalid account ID" });
            return;
        }
        const account = await Account.findOne({_id: req.params.id, user: req.user._id});
        if(!account){
            res.status(404).json({ message: "Account not found" });
            return;
        }
        if(account.zernioAccountId){
            try {
                await zernio.accounts.deleteAccount({path: {accountId: account.zernioAccountId}})
            } catch (error: any) {
                 res.status(500).json({ message: error?.response?.data?.message || error?.message });
                 return
            }
        }
        await account.deleteOne()
        res.json({ message: "Account disconnected successfully" })
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
}