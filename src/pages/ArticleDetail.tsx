import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { db } from '../lib/firebase';
import { doc, getDoc, collection, query, where, limit, getDocs, onSnapshot } from 'firebase/firestore';
import { Calendar, Share2, Facebook, Link2, ArrowLeft, Clock } from 'lucide-react';
import type { NewsArticle } from '../hooks/useNews';
import Toast from '../components/ui/Toast';
import DOMPurify from 'dompurify';
import LiveBlog from '../components/live/LiveBlog';
import SocialShare, { WhatsAppChannelButton } from '../components/SocialShare';
import { useMetaTags } from '../hooks/useMetaTags';
import { publicUrl } from '../lib/siteUrl';
import { warmSharePreview } from '../lib/sharePreview';

const getCategoryPath = (category: string) => {
    const cat = category.toLowerCase();
    // Support both English and Urdu category names for routing
    if (cat.includes('world') || cat.includes('international') || cat.includes('عالمی')) return '/world';
    if (cat.includes('national') || cat.includes('india') || cat.includes('قومی')) return '/national';
    if (cat.includes('deccan') || cat.includes('hyderabad') || cat.includes('telangana') || cat.includes('دکن')) return '/deccan';
    if (cat.includes('essays') || cat.includes('article') || cat.includes('business') || cat.includes('مضامین')) return '/articles-essays';
    if (cat.includes('sports') || cat.includes('entertainment') || cat.includes('کھیل')) return '/sports-entertainment';
    if (cat.includes('crime') || cat.includes('accident') || cat.includes('جرائم')) return '/crime-accidents';
    return '/';
};

import { AdBlock } from '../components/home/AdBlock';

// Helper to render content with ads between paragraphs (Urdu optimized)
const renderContentWithAds = (content: string, fontClass: string, postAdImageUrl?: string, postAdLink?: string) => {
    if (!content) return null;

    // Pasted text often joins every word with non-breaking spaces (&nbsp;), which turns a
    // whole paragraph into one "word" that the browser can only cut mid-word. Use normal spaces.
    const sanitized = DOMPurify.sanitize(content).replace(/&nbsp;| /g, ' ');
    // Split into top-level blocks (paragraphs with any attributes, headings, lists, ...)
    // using the browser's parser, so no markup is lost or shown as text.
    const doc = new DOMParser().parseFromString(sanitized, 'text/html');
    const paragraphs = Array.from(doc.body.childNodes)
        .map(node => node.nodeType === Node.ELEMENT_NODE
            ? (node as Element).outerHTML
            : (node.textContent || '').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))
        .filter(Boolean);

    if (paragraphs.length === 0) {
        return <div className={`article-content text-gray-800 leading-[2.7] mb-6 text-xl md:text-2xl ${fontClass}`} dangerouslySetInnerHTML={{ __html: sanitized }} />;
    }

    // Determine where to split (after 2 paragraphs if possible, else after 1)
    const splitIndex = paragraphs.length >= 3 ? 2 : 1;
    const firstPart = paragraphs.slice(0, splitIndex).join('');
    const secondPart = paragraphs.slice(splitIndex).join('');

    return (
        <div className={`article-content text-gray-800 leading-[2.7] mb-6 text-xl md:text-2xl ${fontClass}`}>
            <div dangerouslySetInnerHTML={{ __html: firstPart }} />
            <div className="my-10">
                {postAdImageUrl ? (
                    <AdBlock
                        placement="custom"
                        customImage={postAdImageUrl}
                        customLink={postAdLink}
                        className="!my-0"
                        label="ہمارے اسپانسر"
                    />
                ) : (
                    <AdBlock placement="between_news" className="!my-0" label="ان-آرٹیکل اشتہار" />
                )}
            </div>
            {secondPart && <div dangerouslySetInnerHTML={{ __html: secondPart }} />}
        </div>
    );
};

const ArticleDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [article, setArticle] = useState<NewsArticle | null>(null);
    const [relatedNews, setRelatedNews] = useState<NewsArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [livePageEnabled, setLivePageEnabled] = useState(true);

    useEffect(() => {
        const unsubscribe = onSnapshot(doc(db, 'settings', 'live_config'), (snap) => {
            if (snap.exists()) {
                setLivePageEnabled(snap.data().livePageEnabled ?? true);
            }
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        const fetchArticle = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const docRef = doc(db, 'news', id);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data();
                    const fetchedArticle = {
                        id: docSnap.id,
                        ...data
                    } as NewsArticle;
                    setArticle(fetchedArticle);
                    warmSharePreview(docSnap.id, (data as any).imageUrl);

                    // Fetch related news from same category
                    const relatedQuery = query(
                        collection(db, 'news'),
                        where('category', '==', data.category),
                        limit(4)
                    );
                    const relatedSnap = await getDocs(relatedQuery);
                    const related = relatedSnap.docs
                        .map(doc => ({ id: doc.id, ...doc.data() } as NewsArticle))
                        .filter(item => item.id !== id);
                    setRelatedNews(related);
                } else {
                    setError('Article not found');
                }
            } catch (err: any) {
                console.error("Error fetching article:", err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchArticle();
        window.scrollTo(0, 0);
    }, [id]);

    useMetaTags({
        title: article?.title ? `${article.title} - عصر حاضر` : 'عصر حاضر نیوز',
        description: article?.content?.replace(/<[^>]*>/g, '').slice(0, 160),
        image: article?.imageUrl,
        url: publicUrl()
    });

    useEffect(() => {
        const handleScroll = () => {
            const progress = document.getElementById('reading-progress');
            if (progress) {
                const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
                const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
                const scrolled = (winScroll / height) * 100;
                progress.style.width = scrolled + "%";
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const formatTime = (createdAt: any) => {
        if (!createdAt) return 'ابھی ابھی';
        const date = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
        return date.toLocaleDateString('ur-PK', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    };

    const handleShare = (platform: string) => {
        const url = publicUrl();
        const title = article?.title || 'عصر حاضر نیوز';

        if (platform === 'facebook') {
            window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
        } else if (platform === 'twitter') {
            window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`, '_blank');
        } else if (platform === 'copy') {
            navigator.clipboard.writeText(url);
            setToast({ message: 'لنک کاپی ہو گیا!', type: 'success' });
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-white">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (error || !article) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen bg-white px-4 text-center">
                <h2 className="text-2xl font-serif font-bold text-gray-900 mb-4">{error === 'Article not found' ? 'مضمون نہیں ملا' : error || 'مضمون نہیں ملا'}</h2>
                <Link to="/" className="text-primary hover:underline flex items-center gap-2">
                    <ArrowLeft size={18} className="translate-x-1" /> ہوم پیج پر واپس جائیں
                </Link>
            </div>
        );
    }

    return (
        <article className="bg-white transition-colors duration-300 min-h-screen pb-20 text-right">
            {/* Progression Bar */}
            <div className="hidden md:block fixed top-0 right-0 w-full h-1 bg-gray-100 z-50">
                <div className="h-full bg-primary w-0 transition-all duration-300 float-right" id="reading-progress"></div>
            </div>

            {/* Header / Breadcrumb */}
            <div className="max-w-4xl mx-auto px-4 pt-8 pb-4">
                <div className="flex flex-row items-center gap-2 text-[12px] font-black text-primary mb-6">
                    <Link to="/" className="hover:text-black transition-colors">ہوم</Link>
                    <span>/</span>
                    <Link to={getCategoryPath(article.category)} className="hover:text-black transition-colors">{article.category}</Link>
                    <span>/</span>
                    <span className="text-gray-400 truncate max-w-[150px]">{article.subCategory || 'تازہ ترین'}</span>
                </div>

                {/* LIVE Badge */}
                {livePageEnabled && (article.showInLive || article.isLive) && (
                    <div className="flex flex-row items-center gap-2 mb-4">
                        <span className="inline-flex flex-row-reverse items-center gap-2 bg-red-600 text-white px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-[0.3em] shadow-lg shadow-red-600/30 animate-pulse">
                            <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
                            لائیو
                        </span>
                        <span className="text-xs text-red-600 font-bold">لائیو اپ ڈیٹ ہو رہا ہے</span>
                    </div>
                )}

                <h1 className={`text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black text-gray-900 !leading-[2.2] py-1 mb-4 md:mb-6 ${article.titleFont || 'font-serif'}`}>
                    {article.title}
                </h1>

                {article.subHeadline && (
                    <p className="text-lg md:text-2xl text-gray-600 font-serif not-italic mb-8 !leading-[2.1] border-r-4 border-primary pr-6 py-2">
                        {article.subHeadline}
                    </p>
                )}

                <div className="flex flex-wrap flex-row items-center justify-between gap-6 pb-8 border-b border-gray-100">
                    <div className="flex flex-row-reverse items-center gap-4 text-right">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-primary to-primary/80 flex items-center justify-center text-white font-black text-lg shadow-lg">
                            {article.author?.[0] || 'ع'}
                        </div>
                        <div>
                            <div className="text-sm font-black text-gray-900 tracking-wider">{article.author || 'عصر حاضر ڈیسک'}</div>
                            <div className="flex flex-row items-center gap-3 text-xs text-gray-500 mt-0.5">
                                <span className="flex flex-row items-center gap-1"><Calendar size={12} className="ml-1" /> {formatTime(article.createdAt)}</span>
                                <span className="flex flex-row items-center gap-1"><Clock size={12} className="ml-1" /> 4 منٹ کا مطالعہ</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button onClick={() => handleShare('facebook')} className="p-2.5 rounded-full bg-gray-50 text-gray-600 hover:bg-primary hover:text-white transition-all shadow-sm">
                            <Facebook size={18} />
                        </button>
                        <button onClick={() => handleShare('twitter')} className="p-2.5 rounded-full bg-gray-50 text-gray-600 hover:bg-black hover:text-white transition-all shadow-sm">
                            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                        </button>
                        <button onClick={() => handleShare('copy')} className="p-2.5 rounded-full bg-gray-50 text-gray-600 hover:bg-primary hover:text-white transition-all shadow-sm">
                            <Link2 size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Featured Image */}
            <div className="max-w-6xl mx-auto px-0 md:px-4 mb-12">
                <div className="relative md:rounded-3xl overflow-hidden shadow-2xl bg-gray-100">
                    <img
                        src={article.imageUrl}
                        alt={article.title}
                        className="w-full h-auto max-h-[700px] object-contain mx-auto block"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/5 to-transparent pointer-events-none"></div>
                </div>

                {/* WhatsApp channel join, right under the image */}
                <div className="mt-5 px-4 md:px-0 flex justify-center">
                    <WhatsAppChannelButton />
                </div>
            </div>

            {/* Content Body */}
            <div className="max-w-4xl mx-auto px-4">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                    <div className="lg:col-span-12">
                        <div className="prose prose-lg max-w-none text-right">
                            {renderContentWithAds(article.content, article.contentFont || 'font-serif', article.postAdImageUrl, article.postAdLink)}
                        </div>

                        {/* Live blog: timestamped updates with per-update sharing */}
                        <LiveBlog articleId={article.id} articleTitle={article.title} isLive={!!(article.showInLive || article.isLive)} />

                        {/* Social Share Section (Dynamic) */}
                        <SocialShare url={publicUrl()} title={article.title} />

                        {/* Article Footer */}
                        <div className="mt-16 pt-8 border-t border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex flex-row flex-wrap gap-2 text-right">
                                {article.hashtags && article.hashtags.length > 0 ? (
                                    article.hashtags.map(tag => (
                                        <Link
                                            key={tag.trim()}
                                            to={`/search?q=${encodeURIComponent(tag.trim())}`}
                                            className="px-3 py-1 bg-primary/5 text-primary text-[12px] font-black rounded-full hover:bg-primary hover:text-white transition-all transform hover:-translate-y-0.5"
                                        >
                                            #{tag.trim()}
                                        </Link>
                                    ))
                                ) : (
                                    ['خبریں', article.category, article.subCategory].filter(Boolean).map(tag => (
                                        <span key={tag} className="px-3 py-1 bg-gray-100 text-gray-600 text-[12px] font-black rounded-full">
                                            #{tag}
                                        </span>
                                    ))
                                )}
                            </div>

                            <div className="flex flex-row items-center gap-4">
                                <span className="text-xs font-black uppercase tracking-widest text-gray-400">کہانی شیئر کریں:</span>
                                <div className="flex gap-2">
                                    <button onClick={() => handleShare('facebook')} className="text-gray-400 hover:text-blue-600 transition-colors"><Facebook size={20} /></button>
                                    <button onClick={() => handleShare('twitter')} className="text-gray-400 hover:text-black transition-colors">
                                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                                    </button>
                                    <button onClick={() => handleShare('copy')} className="text-gray-400 hover:text-primary transition-colors"><Share2 size={20} /></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Related News Section */}
            {relatedNews.length > 0 && (
                <div className="max-w-6xl mx-auto px-4 mt-24 text-right">
                    <div className="flex flex-row items-center justify-between mb-10">
                        <h2 className="text-2xl font-serif font-black text-gray-900 italic underline decoration-primary decoration-4 underline-offset-8">
                            {article.category} سے مزید خبریں
                        </h2>
                        <Link to={getCategoryPath(article.category)} className="text-xs font-black text-primary hover:text-black transition-colors">
                            تمام کہانیاں دیکھیں
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {relatedNews.slice(0, 3).map((item) => (
                            <Link key={item.id} to={`/news/${item.id}`} className="group block text-right">
                                <div className="aspect-video rounded-2xl overflow-hidden mb-4 bg-gray-100">
                                    <img
                                        src={item.imageUrl}
                                        alt={item.title}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                </div>
                                <h3 className="font-serif font-bold text-lg text-gray-900 group-hover:text-primary transition-colors line-clamp-2 leading-[1.6]">
                                    {item.title}
                                </h3>
                                <div className="mt-2 text-[12px] font-black text-gray-400 uppercase tracking-widest">
                                    {formatTime(item.createdAt)}
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            )}


            {/* Toast Notification */}
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
        </article>
    );
};

export default ArticleDetail;
