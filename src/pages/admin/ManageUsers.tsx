import React, { useEffect, useState } from 'react';
import { db, auth } from '../../lib/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { UserCheck, UserX, Clock, Shield, ShieldCheck, Mail, Search, AlertCircle, Calendar, UserMinus } from 'lucide-react';

interface UserProfile {
    uid: string;
    email: string;
    displayName: string;
    role: "admin" | "user" | "editor" | "reader";
    adminRequest: boolean;
    requestStatus: "pending" | "approved" | "rejected" | null;
    appAccess?: string[];
    createdAt?: any;
}

const ManageUsers: React.FC = () => {
    const [requests, setRequests] = useState<UserProfile[]>([]);
    const [admins, setAdmins] = useState<UserProfile[]>([]);
    const [adminsLoading, setAdminsLoading] = useState(true);
    const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        // PART 3: Display all users where requestStatus = "pending"
        const q = query(
            collection(db, 'users'),
            where('adminRequest', '==', true),
            where('requestStatus', '==', 'pending')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const reqData = snapshot.docs.map(doc => ({ ...doc.data(), uid: doc.id } as UserProfile));
            setRequests(reqData);
            setLoading(false);
        });

        // Every user who currently has admin access
        const unsubAdmins = onSnapshot(
            query(collection(db, 'users'), where('role', '==', 'admin')),
            (snapshot) => {
                setAdmins(snapshot.docs.map(d => ({ ...d.data(), uid: d.id } as UserProfile)));
                setAdminsLoading(false);
            },
            (error) => {
                console.error('Error loading admins:', error);
                setAdminsLoading(false);
            }
        );

        return () => { unsubscribe(); unsubAdmins(); };
    }, []);

    const handleRevoke = async (admin: UserProfile) => {
        if (admin.uid === auth.currentUser?.uid) return;
        try {
            await updateDoc(doc(db, 'users', admin.uid), {
                role: 'user',
                requestStatus: null,
                adminRequest: false,
                updatedAt: serverTimestamp()
            });
        } catch (error) {
            console.error('Error removing admin:', error);
            alert('غلطی: ایڈمن رسائی ختم نہیں ہو سکی۔');
        } finally {
            setConfirmRevokeId(null);
        }
    };

    const handleAction = async (uid: string, action: 'approve' | 'reject') => {
        try {
            const userRef = doc(db, 'users', uid);
            if (action === 'approve') {
                // PART 4: Approval Logic
                // For Urdu portal, we give 'admin' role and 'ur' access by default if approved here
                await updateDoc(userRef, {
                    role: 'admin',
                    requestStatus: 'approved',
                    adminRequest: false,
                    appAccess: ['ur', 'en'], // Giving access to both by default for simplicity as requested
                    updatedAt: serverTimestamp()
                });
            } else {
                // PART 4: Reject Logic
                await updateDoc(userRef, {
                    requestStatus: 'rejected',
                    adminRequest: false,
                    updatedAt: serverTimestamp()
                });
            }
        } catch (error) {
            console.error(`Error ${action}ing user:`, error);
            alert(`غلطی: صارف کو ${action === 'approve' ? 'منظور' : 'مسترد'} کرنے میں ناکامی۔`);
        }
    };

    const matchesSearch = (u: UserProfile) =>
        u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.displayName?.toLowerCase().includes(searchTerm.toLowerCase());
    const filteredRequests = requests.filter(matchesSearch);
    const filteredAdmins = admins.filter(matchesSearch);

    return (
        <div className="space-y-8 pb-20" dir="rtl">
            {/* Header */}
            <header className="text-right">
                <h1 className="text-3xl font-black text-gray-900 font-serif tracking-tight">ایڈمن تک رسائی کی درخواستیں</h1>
                <p className="text-sm font-bold text-gray-400 mt-2">انتظامی اجازتوں کا جائزہ لیں اور انتظام کریں</p>
            </header>

            {/* Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-xl shadow-gray-200/50 flex flex-row-reverse items-center justify-between">
                    <div className="text-right">
                        <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">کل زیر التواء</p>
                        <h3 className="text-4xl font-black text-gray-900">{requests.length}</h3>
                    </div>
                    <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                        <Clock size={28} />
                    </div>
                </div>
                <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-xl shadow-gray-200/50 flex flex-row-reverse items-center justify-between">
                    <div className="text-right">
                        <p className="text-[10px] font-black text-green-600 uppercase tracking-widest mb-1">منظور شدہ ایڈمنز</p>
                        <h3 className="text-4xl font-black text-gray-900">{admins.length}</h3>
                    </div>
                    <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center text-green-600">
                        <ShieldCheck size={28} />
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className="relative group">
                <Search className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                <input
                    type="text"
                    placeholder="ای میل یا نام کے ذریعے درخواستیں اور ایڈمنز تلاش کریں..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white border border-gray-100 rounded-[1.5rem] py-5 pr-16 pl-6 text-sm font-bold focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary transition-all shadow-xl shadow-gray-100 text-right"
                />
            </div>

            {/* Requests List */}
            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-gray-200/50 overflow-hidden text-right">
                <div className="p-8 border-b border-gray-50 bg-gray-50/30">
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">منظوری کا پینڈنگ پول</h3>
                </div>

                <div className="divide-y divide-gray-50">
                    {loading ? (
                        <div className="p-20 text-center text-gray-400 animate-pulse font-black tracking-widest text-[10px]">
                            صارف کا ڈیٹا بیس چیک کیا جا رہا ہے...
                        </div>
                    ) : filteredRequests.length === 0 ? (
                        <div className="p-20 text-center space-y-4">
                            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-200">
                                <AlertCircle size={40} />
                            </div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">کوئی پینڈنگ درخواست نہیں ملی</p>
                        </div>
                    ) : (
                        filteredRequests.map((req) => (
                            <div
                                key={req.uid}
                                className="p-8 flex flex-col md:flex-row-reverse items-center justify-between gap-6 hover:bg-gray-50/50 transition-all"
                            >
                                <div className="flex flex-row-reverse items-center gap-5 w-full md:w-auto text-right">
                                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-gray-900 to-gray-700 flex items-center justify-center text-white text-xl font-black">
                                        {req.displayName?.[0] || 'U'}
                                    </div>
                                    <div className="overflow-hidden">
                                        <h4 className="text-base font-black text-gray-900 truncate tracking-tight">
                                            {req.displayName || 'نامعلوم صارف'}
                                        </h4>
                                        <div className="flex flex-row-reverse items-center gap-3 mt-1 justify-start">
                                            <div className="flex flex-row-reverse items-center gap-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                                <Mail size={12} className="text-primary" />
                                                {req.email}
                                            </div>
                                            <div className="flex flex-row-reverse items-center gap-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                                <Calendar size={12} className="text-primary" />
                                                <span>درخواست کی تاریخ: {req.createdAt?.toDate ? req.createdAt.toDate().toLocaleDateString('ur-PK') : 'تازہ درخواست'}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 w-full md:w-auto">
                                    {/* Approve Button */}
                                    <button
                                        onClick={() => handleAction(req.uid, 'approve')}
                                        className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3.5 bg-green-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-green-600 hover:shadow-lg hover:shadow-green-500/20 transition-all active:scale-95"
                                    >
                                        <UserCheck size={16} /> رسائی منظور کریں
                                    </button>

                                    {/* Reject Button */}
                                    <button
                                        onClick={() => handleAction(req.uid, 'reject')}
                                        className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3.5 bg-red-50 text-red-500 border border-red-100 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all active:scale-95"
                                    >
                                        <UserX size={16} /> مسترد کریں
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Approved Admins List */}
            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-gray-200/50 overflow-hidden text-right">
                <div className="p-8 border-b border-gray-50 bg-gray-50/30 flex items-center justify-between">
                    <h3 className="text-sm font-black text-gray-900 !leading-[2]">منظور شدہ ایڈمنز</h3>
                    <span className="text-xs font-bold text-green-700 bg-green-100 px-3 rounded-full !leading-[2]">{admins.length} فعال</span>
                </div>

                <div className="divide-y divide-gray-50">
                    {adminsLoading ? (
                        <div className="p-12 text-center text-gray-400 animate-pulse font-bold text-xs">
                            ایڈمنز لوڈ ہو رہے ہیں...
                        </div>
                    ) : filteredAdmins.length === 0 ? (
                        <div className="p-12 text-center text-xs font-bold text-gray-400">
                            کوئی ایڈمن نہیں ملا
                        </div>
                    ) : (
                        filteredAdmins.map((admin) => {
                            const isMe = admin.uid === auth.currentUser?.uid;
                            return (
                                <div key={admin.uid} className="p-6 md:px-8 flex flex-col md:flex-row items-center justify-between gap-4 hover:bg-gray-50/50 transition-all">
                                    <div className="flex items-center gap-5 w-full md:w-auto min-w-0">
                                        <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-tr from-primary to-amber-600 flex items-center justify-center text-white text-lg font-black">
                                            {admin.displayName?.[0] || 'A'}
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="text-base font-black text-gray-900 truncate flex items-center gap-2 !leading-[2]">
                                                {admin.displayName || 'نامعلوم صارف'}
                                                {isMe && <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 rounded-md !leading-[1.9]">آپ</span>}
                                            </h4>
                                            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-400 truncate" dir="ltr">
                                                <Mail size={12} className="text-primary shrink-0" />
                                                {admin.email}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 w-full md:w-auto">
                                        <span className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-green-50 text-green-700 border border-green-100 rounded-2xl text-xs font-bold">
                                            <Shield size={14} /> ایڈمن
                                        </span>
                                        {!isMe && (confirmRevokeId === admin.uid ? (
                                            <>
                                                <button
                                                    onClick={() => handleRevoke(admin)}
                                                    className="flex-1 md:flex-none px-4 py-2 bg-red-500 text-white rounded-2xl text-xs font-bold hover:bg-red-600 transition-all"
                                                >
                                                    ہاں، رسائی ختم کریں
                                                </button>
                                                <button
                                                    onClick={() => setConfirmRevokeId(null)}
                                                    className="flex-1 md:flex-none px-4 py-2 bg-gray-100 text-gray-600 rounded-2xl text-xs font-bold hover:bg-gray-200 transition-all"
                                                >
                                                    رہنے دیں
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                onClick={() => setConfirmRevokeId(admin.uid)}
                                                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-500 border border-red-100 rounded-2xl text-xs font-bold hover:bg-red-500 hover:text-white transition-all active:scale-95"
                                            >
                                                <UserMinus size={14} /> رسائی ختم کریں
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Security Note */}
            <div className="bg-zinc-900 p-8 rounded-[2.5rem] border border-zinc-800 text-white flex flex-col md:flex-row-reverse items-center justify-between gap-6 text-right font-serif">
                <div>
                    <h3 className="text-lg font-black tracking-tight italic">خبردار: لیول 4 اتھارٹی</h3>
                    <p className="text-[10px] font-bold text-zinc-500 mt-1 uppercase tracking-widest">صارفین کی منظوری کا مطلب خبروں اور اشتہارات پر مکمل کنٹرول دینا ہے</p>
                </div>
                <div className="flex -space-x-3 flex-row-reverse space-x-reverse">
                    {admins.slice(0, 5).map(a => (
                        <div key={a.uid} title={a.displayName || a.email} className="w-10 h-10 rounded-full border-4 border-zinc-900 bg-zinc-800 flex items-center justify-center text-[10px] font-black uppercase">
                            {a.displayName?.[0] || a.email?.[0] || 'A'}
                        </div>
                    ))}
                    {admins.length > 5 && (
                        <div className="w-10 h-10 rounded-full border-4 border-zinc-900 bg-primary flex items-center justify-center text-[10px] font-black">
                            +{admins.length - 5}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ManageUsers;
