import { useEffect, useState } from "react";
import { PLATFORMS } from "../assets/assets";
import { AlertTriangleIcon, ArrowRightIcon, CalendarDaysIcon, CalendarIcon, ClockIcon, RotateCcwIcon, SendIcon, Trash2Icon, XIcon } from "lucide-react";
import api from "../api/axios";
import toast from "react-hot-toast";

const Scheduler = () => {
    const [posts, setPosts] = useState<any[]>([]);
    const [content, setContent] = useState("");
    const [scheduledDate, setScheduledDate] = useState("");
    const [scheduledTime, setScheduledTime] = useState("");
    const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);

    const fetchPosts = async () => {
        try {
            const res = await api.get("/api/posts");
            if (Array.isArray(res.data)) {
                setPosts(res.data);
            }
        } catch (err: any) {
            console.error("Failed to fetch posts:", err);
        }
    };

    useEffect(() => {
        fetchPosts();
        const interval = setInterval(fetchPosts, 10000);
        return () => clearInterval(interval);
    }, []);

    const scheduled = posts.filter((p) => p.status === "scheduled" || p.status === "processing");
    const published = posts.filter((p) => p.status === "published");
    const failed = posts.filter((p) => p.status === "failed");

    const handleDeletePost = async (postId: string) => {
        try {
            await api.delete(`/api/posts/${postId}`);
            toast.success("Post deleted");
            await fetchPosts();
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || "Failed to delete post");
        }
    };

    const handleRetryPost = async (postId: string) => {
        try {
            await api.post(`/api/posts/${postId}/retry`);
            toast.success("Post re-queued for publishing");
            await fetchPosts();
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast.error(msg || "Failed to retry post");
        }
    };

    const togglePlatform = (id: string) =>
        setSelectedPlatforms((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));

    const handleSchedule = async (e: React.FormEvent) => {
        e.preventDefault();

        if (selectedPlatforms.length === 0) {
            toast.error("Please select at least one platform");
            return;
        }

        if (!scheduledDate || !scheduledTime) {
            toast.error("Please select both a date and time");
            return;
        }

        setLoading(true);
        const toastId = toast.loading("Scheduling post...");

        try {
            const scheduledFor = new Date(`${scheduledDate}T${scheduledTime}`);

            if (mediaFile) {
                const formData = new FormData();
                formData.append("content", content);
                formData.append("platforms", JSON.stringify(selectedPlatforms));
                formData.append("scheduledFor", scheduledFor.toISOString());
                formData.append("status", "scheduled");
                formData.append("media", mediaFile);

                await api.post("/api/posts", formData, {
                    headers: { "Content-Type": "multipart/form-data" },
                });
            } else {
                await api.post("/api/posts", {
                    content,
                    platforms: selectedPlatforms,
                    scheduledFor: scheduledFor.toISOString(),
                    status: "scheduled",
                });
            }

            toast.success("Post scheduled successfully!", { id: toastId });
            setContent("");
            setSelectedPlatforms([]);
            setMediaFile(null);
            setScheduledDate("");
            setScheduledTime("");
            await fetchPosts();
        } catch (err: any) {
            console.error("Schedule error:", err);
            toast.error(err?.response?.data?.message || "Failed to schedule post", { id: toastId });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-6 h-full">
            {/* Compose panel */}
            <div className="w-full lg:w-[460px] shrink-0">
                <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <h2 className="text-lg text-slate-700 font-medium">Compose Post</h2>
                    </div>

                    <form className="space-y-5" onSubmit={handleSchedule}>
                        {/* Platforms */}
                        <div>
                            <label className="block text-xs text-slate-500 uppercase mb-2">Platforms</label>
                            <div className="flex flex-wrap gap-3">
                                {PLATFORMS.map((p) => {
                                    const active = selectedPlatforms.includes(p.id);
                                    return (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => togglePlatform(p.id)}
                                            className={`flex items-center gap-1.5 p-3 rounded-md border transition-all duration-150 cursor-pointer ${
                                                active
                                                    ? "bg-red-50 border-red-300 text-red-500 scale-103"
                                                    : "border-slate-200 text-slate-500 hover:border-slate-300"
                                            }`}
                                        >
                                            <p.icon className="size-4.5" />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Content */}
                        <div>
                            <label className="block text-xs text-slate-500 uppercase mb-2">Content</label>
                            <textarea
                                required
                                rows={5}
                                placeholder="What do you want to share today?"
                                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 text-sm placeholder-slate-400 outline-none resize-none"
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                            />
                            <div
                                className={`text-right text-xs mt-1 font-medium ${
                                    content.length > 270 ? "text-red-500" : "text-slate-400"
                                }`}
                            >
                                {content.length}/280
                            </div>
                        </div>

                        {/* Media upload */}
                        <div>
                            <label className="block text-xs text-slate-500 uppercase mb-2">Media (optional)</label>
                            {mediaFile ? (
                                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                                    {mediaFile.type.startsWith("image/") ? (
                                        <img
                                            src={URL.createObjectURL(mediaFile)}
                                            alt="preview"
                                            className="w-full h-40 object-cover"
                                        />
                                    ) : (
                                        <video
                                            src={URL.createObjectURL(mediaFile)}
                                            className="w-full h-40 object-cover"
                                            controls
                                        />
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setMediaFile(null)}
                                        className="absolute top-2 right-2 size-7 bg-slate-900/60 hover:bg-slate-900/80 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                        <XIcon className="size-3.5" />
                                    </button>
                                </div>
                            ) : (
                                <label className="flex items-center justify-center gap-2 p-5 py-10 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-red-300 hover:bg-red-50/30 transition-all group">
                                    <span className="text-sm text-slate-500 group-hover:text-red-600 transition-colors">
                                        Click to upload image or video
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*,video/*"
                                        className="hidden"
                                        onChange={(e) => e.target.files?.[0] && setMediaFile(e.target.files[0])}
                                    />
                                </label>
                            )}
                        </div>

                        {/* Date & Time */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs text-slate-500 uppercase mb-2">Date</label>
                                <div className="relative">
                                    <CalendarIcon className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                    <input
                                        type="date"
                                        required
                                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm outline-none"
                                        value={scheduledDate}
                                        onChange={(e) => setScheduledDate(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs text-slate-500 uppercase mb-2">Time</label>
                                <div className="relative">
                                    <ClockIcon className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                    <input
                                        type="time"
                                        required
                                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-sm outline-none"
                                        value={scheduledTime}
                                        onChange={(e) => setScheduledTime(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex items-center justify-center gap-2 py-3.5 bg-red-500 hover:bg-red-600 transition-all text-white rounded-lg cursor-pointer disabled:opacity-50"
                        >
                            {loading ? (
                                <>
                                    <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Scheduling…
                                </>
                            ) : (
                                <>
                                    Schedule Post
                                    <ArrowRightIcon className="size-4" />
                                </>
                            )}
                        </button>
                    </form>
                </div>
            </div>

            {/* Queue panels */}
            <div className="flex-1 flex flex-col gap-6 min-w-0">
                {/* Upcoming */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100">
                        <CalendarDaysIcon className="size-4 text-zinc-500" />
                        <h3 className="text-slate-900 text-sm font-medium">Upcoming</h3>
                        <span className="ml-auto text-xs font-bold bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-full">
                            {scheduled.length}
                        </span>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                        {scheduled.length === 0 ? (
                            <div className="py-10 text-center text-slate-400 text-sm">No posts scheduled yet</div>
                        ) : (
                            scheduled.map((post) => (
                                <div key={post._id} className="px-5 py-4 hover:bg-slate-50/60 transition-colors">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex gap-1.5 items-center">
                                            {post.platforms?.map((pl: string) => {
                                                const meta = PLATFORMS.find((p) => p.id === pl);
                                                return meta ? <meta.icon key={pl} className="size-3.5 text-slate-400" /> : null;
                                            })}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {post.mediaType && (
                                                <span className="text-xs bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 rounded-md font-semibold capitalize">
                                                    {post.mediaType}
                                                </span>
                                            )}
                                            <span className="text-xs text-slate-400">
                                                {new Date(post.scheduledFor).toLocaleString()}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleDeletePost(post._id)}
                                                title="Delete scheduled post"
                                                className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                                            >
                                                <Trash2Icon className="size-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                    <p className="text-sm text-slate-500 line-clamp-2 max-w-md">{post.content}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Failed */}
                {failed.length > 0 && (
                    <div className="bg-white rounded-2xl border border-red-200 overflow-hidden">
                        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-red-100 bg-red-50/40">
                            <AlertTriangleIcon className="size-4 text-red-500" />
                            <h3 className="text-red-900 text-sm font-medium">Failed</h3>
                            <span className="ml-auto text-xs font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                                {failed.length}
                            </span>
                        </div>
                        <div className="max-h-64 overflow-y-auto divide-y divide-red-50">
                            {failed.map((post) => (
                                <div key={post._id} className="px-5 py-4 hover:bg-red-50/30 transition-colors">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex gap-1.5 items-center">
                                            {post.platforms?.map((pl: string) => {
                                                const meta = PLATFORMS.find((p) => p.id === pl);
                                                return meta ? <meta.icon key={pl} className="size-3.5 text-slate-400" /> : null;
                                            })}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-slate-400">
                                                {new Date(post.scheduledFor).toLocaleString()}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleRetryPost(post._id)}
                                                title="Retry publishing"
                                                className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2 py-1 rounded-md transition-colors cursor-pointer"
                                            >
                                                <RotateCcwIcon className="size-3" />
                                                Retry
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeletePost(post._id)}
                                                title="Delete failed post"
                                                className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                                            >
                                                <Trash2Icon className="size-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                    <p className="text-sm text-slate-600 line-clamp-2">{post.content}</p>
                                    {post.errorMessage && (
                                        <p className="text-xs text-red-600 mt-1.5">{post.errorMessage}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Published */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100">
                        <SendIcon className="size-4 text-zinc-500" />
                        <h3 className="text-slate-900 text-sm font-medium">Published</h3>
                        <span className="ml-auto text-xs font-bold bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded-full">
                            {published.length}
                        </span>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                        {published.length === 0 ? (
                            <div className="py-10 text-center text-slate-400 text-sm">No published posts yet</div>
                        ) : (
                            published.map((post) => (
                                <div key={post._id} className="px-5 py-4 hover:bg-slate-50/60 transition-colors">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex gap-1.5 items-center">
                                            {post.platforms?.map((pl: string) => {
                                                const meta = PLATFORMS.find((p) => p.id === pl);
                                                return meta ? <meta.icon key={pl} className="size-3.5 text-slate-400" /> : null;
                                            })}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {post.mediaType && (
                                                <span className="text-xs bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 rounded-md font-semibold capitalize">
                                                    {post.mediaType}
                                                </span>
                                            )}
                                            <span className="text-xs text-slate-400">
                                                {new Date(post.updatedAt || post.scheduledFor).toLocaleString()}
                                            </span>
                                            <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-full">
                                                Published
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-sm text-slate-500 line-clamp-2 max-w-4/5">{post.content}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Scheduler;
