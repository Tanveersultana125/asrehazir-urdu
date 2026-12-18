import React, { useState } from 'react';
import { db, storage } from '../../lib/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { Radio, Edit2, Trash2, Search, Filter, Calendar, User, ExternalLink, Copy, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNews, type NewsArticle } from '../../hooks/useNews';
import EditNewsModal from '../../components/admin/EditNewsModal';
import ConfirmationModal from '../../components/admin/ConfirmationModal';
import Toast from '../../components/ui/Toast';
import { publicUrl } from '../../lib/siteUrl';
import { warmSharePreview } from '../../lib/sharePreview';

const ManageNews: React.FC = () => {
    const navigate = useNavigate();
    const { news, loading, formatTime } = useNews('All', 100);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('All');
    const [editingArticle, setEditingArticle] = useState<NewsArticle | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // New state for modal and toast
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null; imageUrl?: string }>({
        isOpen: false,
        id: null,
        imageUrl: undefined
    });
    const [isDeleting, setIsDeleting] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    const handleDeleteClick = (id: string, imageUrl?: string) => {
        setDeleteModal({ isOpen: true, id, imageUrl });
    };

    const confirmDelete = async () => {
        if (!deleteModal.id) return;
        setIsDeleting(true);
        try {
            await deleteDoc(doc(db, 'news', deleteModal.id));
            if (deleteModal.imageUrl && !deleteModal.imageUrl.includes('placeholder')) {
                try {
                    const imageRef = ref(storage, deleteModal.imageUrl);
                    await deleteObject(imageRef);
                } catch (storageErr) {
                    console.error("Error deleting image from storage:", storageErr);
                }
            }
            setToast({ message: 'Article deleted successfully', type: 'success' });
            setDeleteModal({ isOpen: false, id: null });
        } catch (error) {
            console.error("Error deleting article:", error);
            setToast({ message: 'Failed to delete article', type: 'error' });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleCopyLink = (id: string, imageUrl?: string) => {
        warmSharePreview(id, imageUrl);
        const url = publicUrl(`/news/${id}`);
        navigator.clipboard.writeText(url);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const filteredNews = news.filter(item => {
        const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = filterCategory === 'All' || item.category === filterCategory;
        return matchesSearch && matchesCategory;
    });

    const categories = ['All', 'عالمی خبریں', 'قومی خبریں', 'دکن نیوز', 'مضامین اور مقالہ جات', 'کھیل اور تفریح', 'جرائم اور حادثات'];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-1 bg-primary"></div>
                        <span className="text-[12px] font-bold text-primary uppercase tracking-widest">Archive Manager</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-serif font-black text-gray-900">Manage Content</h1>
                    <p className="text-gray-500 text-lg mt-1 max-w-xl">Edit, update, or permanently remove articles from the archive.</p>
                </div>
            </div>

            {/* Filters & Search */}
            <div className="bg-white p-6 rounded-[2rem] border border-gray-100 flex flex-col md:flex-row gap-6 items-center shadow-sm">
                <div className="relative flex-1 w-full group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" />
                    <input
                        type="text"
                        placeholder="Search headlines or keywords..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 bg-gray-50 outline-none focus:ring-2 focus:ring-primary transition-all text-lg"
                    />
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="relative w-full md:w-64">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <select
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-100 bg-gray-50 outline-none focus:ring-2 focus:ring-primary text-lg font-bold min-h-[3.5rem]"
                        >
                            {categories.map(cat => <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            {/* News List */}
            <div className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                                <th className="p-6 text-[12px] font-bold uppercase tracking-widest text-gray-500 text-center">Media</th>
                                <th className="p-6 text-[12px] font-bold uppercase tracking-widest text-gray-500">Details</th>
                                <th className="p-6 text-[12px] font-bold uppercase tracking-widest text-gray-500">Category</th>
                                <th className="p-6 text-[12px] font-bold uppercase tracking-widest text-gray-500 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={4} className="p-24 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                                            <span className="text-sm font-bold text-gray-400">Loading archive...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredNews.length > 0 ? (
                                filteredNews.map((item) => (
                                    <tr key={item.id} className="group hover:bg-gray-50/50 transition-all duration-300">
                                        <td className="p-6">
                                            <div className="w-16 h-16 mx-auto rounded-2xl overflow-hidden bg-gray-100 border border-gray-200 shadow-sm transition-transform group-hover:scale-105">
                                                <img
                                                    src={item.imageUrl}
                                                    alt={item.title}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/150')}
                                                />
                                            </div>
                                        </td>
                                        <td className="p-6 max-w-md">
                                            <div className="space-y-1">
                                                <h3 dir="rtl" className="text-lg font-bold text-gray-900 line-clamp-1 group-hover:text-primary transition-colors text-right">{item.title}</h3>
                                                <div className="flex items-center gap-3 text-[12px] text-gray-400 font-bold">
                                                    <span className="flex items-center gap-1"><User size={12} className="text-primary mr-1" /> {item.author || 'Desk'}</span>
                                                    <span>•</span>
                                                    <span className="flex items-center gap-1"><Calendar size={12} className="mr-1" /> {formatTime(item.createdAt)}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex flex-col items-start gap-1.5">
                                                <span className="inline-block px-3 py-1 bg-primary/5 text-primary text-[12px] font-bold rounded-full border border-primary/10">
                                                    {item.category}
                                                </span>
                                                <span className="text-[12px] text-gray-400 font-bold pl-1">
                                                    {item.subCategory || 'General'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => window.open(`/news/${item.id}`, '_blank')}
                                                    className="p-3 rounded-xl bg-gray-50 text-gray-500 hover:text-primary hover:bg-primary/5 transition-all shadow-sm"
                                                    title="View live"
                                                >
                                                    <ExternalLink size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleCopyLink(item.id, item.imageUrl)}
                                                    className={`p-3 rounded-xl transition-all shadow-sm ${copiedId === item.id ? 'bg-green-500 text-white' : 'bg-gray-50 text-gray-500 hover:text-primary hover:bg-primary/5'}`}
                                                    title="Copy link"
                                                >
                                                    {copiedId === item.id ? <Check size={18} /> : <Copy size={18} />}
                                                </button>
                                                <button
                                                    onClick={() => navigate(`/admin/live/${item.id}`)}
                                                    className={`p-3 rounded-xl transition-all shadow-sm ${(item.isLive || item.showInLive) ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-500 hover:text-red-600 hover:bg-red-50'}`}
                                                    title="Live updates"
                                                >
                                                    <Radio size={18} />
                                                </button>
                                                <button
                                                    onClick={() => setEditingArticle(item)}
                                                    className="p-3 rounded-xl bg-gray-50 text-gray-500 hover:text-primary hover:bg-primary/5 transition-all shadow-sm"
                                                    title="Edit"
                                                >
                                                    <Edit2 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteClick(item.id, item.imageUrl)}
                                                    className="p-3 rounded-xl bg-gray-50 text-gray-500 hover:text-primary hover:bg-primary/5 transition-all shadow-sm"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={4} className="p-24 text-center">
                                        <div className="flex flex-col items-center gap-2 opacity-30">
                                            <Search size={48} className="text-gray-400 mb-2" />
                                            <p className="text-lg font-black italic">No matching articles</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                {/* Pagination Placeholder */}
                <div className="p-6 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-400">Showing {filteredNews.length} of {news.length} articles</span>
                    <div className="flex gap-2">
                        <button disabled className="px-6 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-300">Previous</button>
                        <button disabled className="px-6 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-900 shadow-sm">Next</button>
                    </div>
                </div>
            </div>

            {editingArticle && (
                <EditNewsModal
                    article={editingArticle}
                    onClose={() => setEditingArticle(null)}
                    onSuccess={() => {
                        setEditingArticle(null);
                    }}
                />
            )}

            {/* Confirmation Modal */}
            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })}
                onConfirm={confirmDelete}
                title="Delete Article"
                message="Are you sure you want to delete this article? This action cannot be undone."
                confirmText="Delete Permanently"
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

export default ManageNews;
