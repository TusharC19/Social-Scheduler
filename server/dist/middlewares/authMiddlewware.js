import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
export const protect = async (req, res, next) => {
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        try {
            const token = req.headers.authorization.split(" ")[1];
            const secret = process.env.JWT_SECRET;
            if (!secret) {
                throw new Error("JWT_SECRET is not configured");
            }
            const decoded = jwt.verify(token, secret);
            req.user = await User.findById(decoded.id).select("-password");
            if (!req.user) {
                res.status(401).json({ message: "Not authorized, user not found" });
                return;
            }
            next();
        }
        catch (error) {
            res.status(401).json({ message: error?.message || "Not authorized, token failed" });
            return;
        }
    }
    else {
        res.status(401).json({ message: "Not authorized, no token" });
        return;
    }
};
