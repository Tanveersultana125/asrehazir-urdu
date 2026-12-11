import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, Edit2, Trash2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { newsService } from '../../services/newsService';
import type { UrduPost } from '../../services/newsService';
import ConfirmationModal from '../../components/admin/ConfirmationModal';
import Toast from '../../components/ui/Toast';


const UrduAdminDashboard: React.FC = () => {
    const { userData } = useAuth();
    const navigate = useNavigate();
    const [posts, setPosts] = useState<UrduPost[]>([]);
    const [loading, setLoading] = useState(true);

    // New state for modal and toast
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({
        isOpen: false,
        id: null
    });
    const [isDeleting, setIsDeleting] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        const unsubscribe = newsService.subscribeToPosts((fetchedPosts) => {
            setPosts(fetchedPosts);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleDeleteClick = (postId: string) => {
        setDeleteModal({ isOpen: true, id: postId });
    };

    const confirmDelete = async () => {
        if (!deleteModal.id) return;
        setIsDeleting(true);
        try {
            await newsService.deletePost(deleteModal.id);
            setToast({ message: 'Story deleted successfully.', type: 'success' });
            setDeleteModal({ isOpen: false, id: null });
        } catch (error) {
            console.error("Error deleting post:", error);
            setToast({ message: 'Failed to delete story.', type: 'error' });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleToggleStatus = async (postId: string, currentStatus: 'published' | 'draft') => {
        try {
            await newsService.toggleStatus(postId, currentStatus);
            setToast({ message: `Story status changed to: ${currentStatus === 'published' ? 'Draft' : 'Published'}`, type: 'success' });
        } catch (error) {
            console.error("Error toggling status:", error);
            setToast({ message: 'Failed to change status.', type: 'error' });
        }
    };



    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* 1. WELCOME BANNER (Integrated) */}
            <div className="relative overflow-hidden bg-white p-8 md:p-12 rounded-[2rem] border border-gray-100 shadow-sm">
                <div className="relative z-10 lg:max-w-2xl">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="px-3 py-1 bg-primary text-[10px] font-bold text-white uppercase tracking-widest rounded-full">Urdu News Hub Active</span>
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                    </div>
                    <h1 className="text-3xl md:text-5xl lg:text-7xl font-black text-gray-900 leading-none mb-4 tracking-tighter">
                        Welcome, <span className="text-primary italic">{userData?.role === 'admin' ? 'Admin' : 'Editor'}!</span>
                    </h1>
                    <p className="text-gray-500 text-sm md:text-xl font-sans leading-relaxed">
                        Welcome to the Asre Hazir <span className="text-black font-bold underline decoration-primary decoration-4 underline-offset-8">Urdu Management Desk</span>. Manage all your Urdu stories from here.
                    </p>

                    <div className="mt-10 flex flex-wrap gap-4">
                        <button
                            onClick={() => navigate('/admin/add-news')}
                            className="w-full sm:w-auto bg-primary hover:bg-black text-white px-10 py-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-3 shadow-lg shadow-primary/20 group"
                        >
                            Publish New Story <Plus size={16} className="group-hover:rotate-90 transition-transform" />
                        </button>
                        <button
                            onClick={() => window.open('/', '_blank')}
                            className="w-full sm:w-auto bg-zinc-100 text-zinc-900 px-10 py-4 rounded-xl font-bold text-sm transition-all hover:bg-zinc-200"
                        >
                            View Live Portal
                        </button>
                    </div>
                </div>

                {/* Decorative elements */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full -mr-32 -mt-32 blur-[100px]"></div>
            </div>

            {/* Dashboard Grid */}
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Main Content: News List */}
                <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="p-6 md:p-8 border-b border-gray-50 bg-gray-50/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                        <h2 className="text-xl font-bold text-gray-800">Recent Stories ({posts.length})</h2>
                        <button
                            className="text-[10px] font-black text-primary uppercase tracking-widest hover:underline"
                            onClick={() => navigate('/admin/editor')}
                        >
                            View All Stories
                        </button>
                    </div>

                    <div className="divide-y divide-gray-50">
                        {loading ? (
                            <div className="p-20 text-center text-gray-400">Loading...</div>
                        ) : posts.length > 0 ? (
                            posts.map((post) => (
                                <div key={post.id} className="p-4 md:p-6 flex flex-col sm:flex-row items-center justify-between hover:bg-gray-50/50 transition-colors group gap-4">
                                    <Link to={`/news/${post.id}`} className="flex items-center gap-4 w-full">
                                        <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl bg-gray-50 flex-shrink-0 overflow-hidden border border-gray-100">
                                            {post.imageUrl ? (
                                                <img src={post.imageUrl} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-200 uppercase font-black text-[10px]">No Img</div>
                                            )}
                                        </div>
                                        <div className="space-y-1 overflow-hidden">
                                            <h3 className="text-sm md:text-lg font-bold text-gray-900 group-hover:text-primary transition-colors truncate" dir="rtl">
                                                {post.title}
                                            </h3>
                                            <div className="flex items-center gap-4 text-[10px] md:text-sm text-gray-400">
                                                <span>{post.updatedAt?.toDate().toLocaleTimeString('en-IN')}</span>
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${post.status === 'published' ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                                                    {post.status === 'published' ? 'Published' : 'Draft'}
                                                </span>
                                            </div>
                                        </div>
                                    </Link>
                                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                        <button
                                            onClick={() => handleToggleStatus(post.id!, post.status)}
                                            className={`p-2 rounded-lg transition-colors ${post.status === 'published' ? 'text-green-600 bg-green-50' : 'text-gray-400 bg-gray-100'}`}
                                            title={post.status === 'published' ? 'Unpublish' : 'Publish'}
                                        >
                                            {post.status === 'published' ? <Eye size={18} /> : <EyeOff size={18} />}
                                        </button>
                                        <button
                                            onClick={() => navigate(`/admin/editor/${post.id}`)}
                                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                            title="Edit"
                                        >
                                            <Edit2 size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteClick(post.id!)}
                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                            title="Delete"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="p-20 text-center text-gray-400 font-bold">No stories found. Please add a new story.</div>
                        )}
                    </div>
                </div>

                {/* Sidebar: Widgets */}
                <div className="lg:col-span-4 space-y-8">
                    {/* Activity Feed Widget */}
                    <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
                        <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-6">System Status</h3>
                        <div className="space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                <p className="text-sm font-bold text-gray-700">Server Online</p>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                <p className="text-sm font-bold text-gray-700">Database Secure</p>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                <p className="text-sm font-bold text-gray-700">Live Broadcast Running</p>
                            </div>
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="bg-primary p-8 rounded-3xl text-white shadow-lg shadow-primary/20">
                        <div className="flex justify-between items-start mb-8">
                            <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Your Impact</h3>
                            <button className="text-white/40 hover:text-white transition-colors">
                                <Plus size={16} />
                            </button>
                        </div>
                        <div className="space-y-1">
                            <p className="text-5xl font-black italic">14.2k</p>
                            <p className="text-xs font-bold opacity-60">Total readers this month</p>
                        </div>
                    </div>

                    {/* Pro Tip */}
                    <div className="bg-zinc-900 p-8 rounded-3xl text-white">
                        <p className="text-xs font-black uppercase tracking-[0.3em] text-primary mb-4">Pro Tip</p>
                        <p className="text-lg leading-relaxed font-bold opacity-90">
                            Good images make a story 3x more popular. Mind the pixels!
                        </p>
                    </div>
                </div>
            </div>

            {/* Confirmation Modal */}
            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })}
                onConfirm={confirmDelete}
                title="Delete Story"
                message="Are you sure you want to delete this story?"
                confirmText="Delete"
                cancelText="Cancel"
                isLoading={isDeleting}
            />

            {/* Toast Notification */}
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
        </div>
    );
};

export default UrduAdminDashboard;
