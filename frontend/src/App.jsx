import React, { useState, useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

const DoughnutChart = ({ income, expense, debt, isDark }) => {
    const chartRef = useRef(null);
    const chartInstance = useRef(null);

    useEffect(() => {
        if (chartInstance.current) chartInstance.current.destroy();
        const ctx = chartRef.current.getContext('2d');
        Chart.defaults.color = isDark ? '#94a3b8' : '#64748b';

        chartInstance.current = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['دخل', 'مصروف', 'ديون'],
                datasets: [{ data: [income, expense, debt], backgroundColor: ['#10b981', '#f43f5e', '#6366f1'], borderWidth: 0, hoverOffset: 4 }]
            },
            options: { cutout: '80%', plugins: { legend: { display: false } }, responsive: true, maintainAspectRatio: false }
        });
        return () => {
            if(chartInstance.current) chartInstance.current.destroy();
        };
    }, [income, expense, debt, isDark]);

    return <div className="relative h-40 w-40 mx-auto"><canvas ref={chartRef}></canvas></div>;
};

const App = () => {
    const defaultData = {
        transactions: [],
        subscriptions: [],
        settings: {
            currencies: ['ريال يمني', 'سعودي', 'دولار'],
            limit: 0,
            darkMode: false,
            cats: { income: ['راتب', 'أعمال حرة', 'أخرى'], expense: ['طعام', 'فواتير', 'إيجار', 'مواصلات'] }
        }
    };

    const [data, setData] = useState(() => JSON.parse(localStorage.getItem('smart_acc_pro_v4')) || defaultData);
    const [viewState, setViewState] = useState('dashboard');
    const [addType, setAddType] = useState('expense');
    const [filterType, setFilterType] = useState('all');
    const [activeCurrency, setActiveCurrency] = useState(data.settings.currencies[0] || 'ريال يمني');

    const [newCurrencyInput, setNewCurrencyInput] = useState('');
    const [newIncCatInput, setNewIncCatInput] = useState('');
    const [newExpCatInput, setNewExpCatInput] = useState('');

    const fileInputRef = useRef(null);

    // المنطق الجديد للعودة عبر زر الأندرويد باستخدام History API
    const setView = (newView) => {
        setViewState(newView);
        window.history.pushState({ view: newView }, '', '#' + newView);
    };

    useEffect(() => {
        const handlePopState = (event) => {
            if (event.state && event.state.view) {
                setViewState(event.state.view);
            } else {
                const hash = window.location.hash.replace('#', '');
                if (hash) setViewState(hash);
                else setViewState('dashboard');
            }
        };
        window.addEventListener('popstate', handlePopState);
        
        const initialHash = window.location.hash.replace('#', '');
        if (initialHash) setViewState(initialHash);
        else window.history.replaceState({ view: 'dashboard' }, '', '#dashboard');

        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    useEffect(() => {
        localStorage.setItem('smart_acc_pro_v4', JSON.stringify(data));
        if (data.settings.darkMode) document.documentElement.classList.add('dark');
        else document.documentElement.classList.remove('dark');

        if(!data.settings.currencies.includes(activeCurrency) && data.settings.currencies.length > 0) {
            setActiveCurrency(data.settings.currencies[0]);
        }
    }, [data, activeCurrency]);

    useEffect(() => {
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth();
        const currentYear = currentDate.getFullYear();
        let hasChanges = false;
        let newTransactions = [...data.transactions];

        if(data.subscriptions && data.subscriptions.length > 0) {
            data.subscriptions.forEach(sub => {
                const existsThisMonth = newTransactions.some(t =>
                    t.subId === sub.id && new Date(t.date).getMonth() === currentMonth && new Date(t.date).getFullYear() === currentYear
                );

                if (!existsThisMonth) {
                    newTransactions.unshift({
                        id: Date.now() + Math.random(),
                        subId: sub.id,
                        type: sub.type,
                        amount: sub.amount,
                        currency: sub.currency || activeCurrency,
                        category: sub.category,
                        note: (sub.note || '') + ' (تلقائي)',
                        date: currentDate.toISOString().split('T')[0]
                    });
                    hasChanges = true;
                }
            });
            if(hasChanges) setData(prev => ({ ...prev, transactions: newTransactions }));
        }
    }, []);

    const calcTotals = () => {
        let inc = 0, exp = 0, debtIn = 0, debtOut = 0;
        data.transactions.filter(t => t.currency === activeCurrency).forEach(t => {
            if (t.type === 'income') inc += t.amount;
            if (t.type === 'expense') exp += t.amount;
            if (t.type === 'debt_in') debtIn += t.amount;
            if (t.type === 'debt_out') debtOut += t.amount;
        });
        return { inc, exp, debtIn, debtOut, balance: (inc + debtOut) - (exp + debtIn) };
    };

    const totals = calcTotals();

    const handleAdd = (e) => {
        e.preventDefault();
        const form = e.target;
        const isRecurring = form.recurring?.checked;
        const selectedCurrency = form.currency.value;

        const newTrans = {
            id: Date.now(),
            type: addType,
            amount: parseFloat(form.amount.value),
            currency: selectedCurrency,
            category: form.category?.value || 'عام',
            note: form.note.value,
            date: form.date.value
        };

        setData(prev => {
            let newData = { ...prev, transactions: [newTrans, ...prev.transactions] };
            if(isRecurring) {
                if(!newData.subscriptions) newData.subscriptions = [];
                newData.subscriptions.push({
                    id: Date.now() + 1,
                    type: addType,
                    amount: newTrans.amount,
                    currency: newTrans.currency,
                    category: newTrans.category,
                    note: newTrans.note
                });
                newData.transactions[0].subId = newData.subscriptions[newData.subscriptions.length - 1].id;
            }
            return newData;
        });
        setActiveCurrency(selectedCurrency);
        setView('dashboard');
    };

    const deleteTrans = (id) => {
        if(window.confirm('هل أنت متأكد من الحذف؟')) setData(prev => ({ ...prev, transactions: prev.transactions.filter(t => t.id !== id) }));
    };

    const addCurrency = () => {
        if(newCurrencyInput.trim() && !data.settings.currencies.includes(newCurrencyInput.trim())) {
            setData(prev => ({ ...prev, settings: { ...prev.settings, currencies: [...prev.settings.currencies, newCurrencyInput.trim()] } }));
            setNewCurrencyInput('');
        }
    };
    const removeCurrency = (curr) => {
        if(data.settings.currencies.length === 1) return window.alert("يجب أن تبقي عملة واحدة على الأقل!");
        if(window.confirm(`هل أنت متأكد من حذف عملة "${curr}"؟`)) {
            setData(prev => ({ ...prev, settings: { ...prev.settings, currencies: prev.settings.currencies.filter(c => c !== curr) } }));
        }
    };

    const addCategory = (type) => {
        const inputVal = type === 'income' ? newIncCatInput : newExpCatInput;
        if(inputVal.trim() && !data.settings.cats[type].includes(inputVal.trim())) {
            setData(prev => ({
                ...prev,
                settings: { ...prev.settings, cats: { ...prev.settings.cats, [type]: [...prev.settings.cats[type], inputVal.trim()] } }
            }));
            type === 'income' ? setNewIncCatInput('') : setNewExpCatInput('');
        }
    };
    const removeCategory = (type, cat) => {
        if(data.settings.cats[type].length === 1) return window.alert("يجب أن تبقي تصنيفاً واحداً على الأقل!");
        if(window.confirm(`هل أنت متأكد من حذف تصنيف "${cat}"؟`)) {
            setData(prev => ({
                ...prev,
                settings: { ...prev.settings, cats: { ...prev.settings.cats, [type]: prev.settings.cats[type].filter(c => c !== cat) } }
            }));
        }
    };

    const exportData = () => {
        const dataStr = JSON.stringify(data);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a"); link.href = url; link.download = `Backup_${new Date().toISOString().split('T')[0]}.json`; link.click();
    };

    const importData = (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                if(importedData.transactions) { setData(importedData); window.alert("✅ تم الاستعادة بنجاح!"); setView('dashboard'); }
            } catch (err) { window.alert("❌ الملف غير صالح!"); }
        }; reader.readAsText(file);
    };

    const toggleDarkMode = () => setData(prev => ({ ...prev, settings: { ...prev.settings, darkMode: !prev.settings.darkMode } }));

    const filteredTransactions = data.transactions.filter(t => {
        const matchCurrency = t.currency === activeCurrency;
        const matchType = filterType === 'all' ? true : (filterType === 'debt' ? t.type.startsWith('debt') : t.type === filterType);
        return matchCurrency && matchType;
    });

    const CurrencyTabs = () => (
        <div className="flex gap-2 mb-4 overflow-x-auto hide-scroll pb-2">
            {data.settings.currencies.map(c => (
                <button key={c} onClick={() => setActiveCurrency(c)}
                    className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-bold transition shadow-sm ${activeCurrency === c ? 'bg-primary text-white' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-700'}`}>
                    {c}
                </button>
            ))}
        </div>
    );

    return (
        <div className="max-w-md mx-auto min-h-screen relative pb-20 transition-colors duration-300">
            <header className="bg-white dark:bg-slate-800 px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-10 border-b border-slate-100 dark:border-slate-700 transition-colors">
                <button onClick={toggleDarkMode} className="text-slate-400 hover:text-primary transition"><i className={`fas ${data.settings.darkMode ? 'fa-sun text-yellow-400' : 'fa-moon'} text-xl`}></i></button>
                <h1 className="font-black text-xl text-dark dark:text-white tracking-tight">المحاسب الذكي <span className="text-primary">برو</span></h1>
                <button onClick={() => setView('dashboard')} className={`transition ${viewState === 'dashboard' ? 'text-primary' : 'text-slate-400 hover:text-primary'}`}><i className="fas fa-home text-xl"></i></button>
            </header>

            <main className="p-4">
                {viewState === 'dashboard' && (
                    <div className="space-y-6">
                        <CurrencyTabs />
                        <div className="bg-gradient-to-br from-primary to-indigo-700 dark:from-indigo-900 dark:to-slate-800 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
                            <p className="text-indigo-100 text-sm font-semibold mb-1">الرصيد الكلي ({activeCurrency})</p>
                            <h2 className="text-4xl font-black mb-1">{totals.balance.toLocaleString()}</h2>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-slate-400 font-bold">الدخل</p>
                                    <p className="font-black text-secondary text-lg">{totals.inc.toLocaleString()}</p>
                                </div>
                                <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-secondary flex items-center justify-center"><i className="fas fa-arrow-up"></i></div>
                            </div>
                            <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-slate-400 font-bold">المصروف</p>
                                    <p className="font-black text-danger text-lg">{totals.exp.toLocaleString()}</p>
                                </div>
                                <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-900/30 text-danger flex items-center justify-center"><i className="fas fa-arrow-down"></i></div>
                            </div>
                        </div>
                        {(totals.inc > 0 || totals.exp > 0 || totals.debtIn > 0 || totals.debtOut > 0) && (
                            <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700">
                                <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-4 text-center">التدفق النقدي ({activeCurrency})</h3>
                                <DoughnutChart income={totals.inc} expense={totals.exp} debt={totals.debtIn + totals.debtOut} isDark={data.settings.darkMode} />
                            </div>
                        )}
                    </div>
                )}

                {viewState === 'history' && (
                    <div className="space-y-4">
                        <h2 className="font-black text-xl mb-4 text-dark dark:text-white">سجل العمليات</h2>
                        <CurrencyTabs />
                        <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl mb-4">
                            <button onClick={()=>setFilterType('all')} className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${filterType==='all' ? 'bg-white dark:bg-slate-700 shadow text-primary' : 'text-slate-500 dark:text-slate-400'}`}>الكل</button>
                            <button onClick={()=>setFilterType('income')} className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${filterType==='income' ? 'bg-white dark:bg-slate-700 shadow text-secondary' : 'text-slate-500 dark:text-slate-400'}`}>دخل</button>
                            <button onClick={()=>setFilterType('expense')} className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${filterType==='expense' ? 'bg-white dark:bg-slate-700 shadow text-danger' : 'text-slate-500 dark:text-slate-400'}`}>مصروف</button>
                            <button onClick={()=>setFilterType('debt')} className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${filterType==='debt' ? 'bg-white dark:bg-slate-700 shadow text-indigo-500' : 'text-slate-500 dark:text-slate-400'}`}>ديون</button>
                        </div>
                        <div className="space-y-3">
                            {filteredTransactions.map(t => (
                                <div key={t.id} className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm flex justify-between items-center border border-slate-50 dark:border-slate-700">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white ${t.type === 'income' ? 'bg-secondary' : t.type === 'expense' ? 'bg-danger' : 'bg-indigo-500'}`}>
                                            <i className={`fas ${t.type === 'income' ? 'fa-wallet' : t.type === 'expense' ? 'fa-shopping-cart' : 'fa-handshake'}`}></i>
                                        </div>
                                        <div>
                                            <p className="font-bold text-sm text-slate-700 dark:text-slate-200">{t.category}</p>
                                            <p className="text-xs text-slate-400">{t.date} {t.note && `- ${t.note}`}</p>
                                        </div>
                                    </div>
                                    <div className="text-left flex flex-col items-end gap-1">
                                        <p className={`font-black ${t.type === 'income' || t.type === 'debt_in' ? 'text-secondary' : 'text-danger'}`}>
                                            {t.type === 'expense' || t.type === 'debt_out' ? '-' : '+'}{t.amount.toLocaleString()} <span className="text-xs font-normal">{t.currency}</span>
                                        </p>
                                        <button onClick={() => deleteTrans(t.id)} className="text-slate-300 hover:text-danger dark:hover:text-danger"><i className="fas fa-trash-alt text-xs"></i></button>
                                    </div>
                                </div>
                            ))}
                            {filteredTransactions.length === 0 && <p className="text-center text-slate-400 py-10">لا توجد عمليات لهذه العملة</p>}
                        </div>
                    </div>
                )}

                {viewState === 'add' && (
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700">
                        <h2 className="font-black text-xl text-center mb-6 text-dark dark:text-white">تسجيل حركة جديدة</h2>
                        <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-xl mb-6">
                            <button onClick={()=>setAddType('expense')} className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${addType==='expense' ? 'bg-white dark:bg-slate-600 shadow text-danger dark:text-rose-400' : 'text-slate-500 dark:text-slate-300'}`}>مصروف</button>
                            <button onClick={()=>setAddType('income')} className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${addType==='income' ? 'bg-white dark:bg-slate-600 shadow text-secondary dark:text-emerald-400' : 'text-slate-500 dark:text-slate-300'}`}>دخل</button>
                            <button onClick={()=>setAddType('debt_in')} className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${addType.startsWith('debt') ? 'bg-white dark:bg-slate-600 shadow text-primary dark:text-indigo-400' : 'text-slate-500 dark:text-slate-300'}`}>دين</button>
                        </div>

                        <form onSubmit={handleAdd} className="space-y-4">
                            {addType.startsWith('debt') && (
                                 <div className="flex gap-2 mb-4">
                                    <button type="button" onClick={()=>setAddType('debt_in')} className={`flex-1 py-2 border-2 rounded-xl font-bold ${addType==='debt_in' ? 'border-primary text-primary bg-indigo-50 dark:bg-indigo-900/30' : 'border-slate-100 dark:border-slate-600 text-slate-400 dark:text-slate-300'}`}>لنا (دائن)</button>
                                    <button type="button" onClick={()=>setAddType('debt_out')} className={`flex-1 py-2 border-2 rounded-xl font-bold ${addType==='debt_out' ? 'border-danger text-danger bg-rose-50 dark:bg-rose-900/30' : 'border-slate-100 dark:border-slate-600 text-slate-400 dark:text-slate-300'}`}>علينا (مدين)</button>
                                </div>
                            )}
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1 block">المبلغ</label>
                                    <input type="number" name="amount" required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 dark:text-white rounded-xl px-4 py-3 font-bold text-lg outline-none" placeholder="0.00" />
                                </div>
                                <div className="w-1/3">
                                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1 block">العملة</label>
                                    <select name="currency" defaultValue={activeCurrency} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 dark:text-white rounded-xl px-3 py-3 text-sm font-bold outline-none">
                                        {data.settings.currencies.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1 block">{addType.startsWith('debt') ? 'الشخص/الجهة' : 'التصنيف'}</label>
                                {addType.startsWith('debt') ? (
                                    <input type="text" name="category" required className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 dark:text-white rounded-xl px-4 py-3 font-bold outline-none" placeholder="اسم الشخص..." />
                                ) : (
                                    <select name="category" className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 dark:text-white rounded-xl px-4 py-3 font-bold outline-none">
                                        {addType === 'income' ? data.settings.cats.income.map(c => <option key={c}>{c}</option>) : data.settings.cats.expense.map(c => <option key={c}>{c}</option>)}
                                    </select>
                                )}
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1 block">التاريخ</label>
                                <input type="date" name="date" required defaultValue={new Date().toISOString().split('T')[0]} className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 dark:text-white rounded-xl px-4 py-3 font-bold outline-none" />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1 block">ملاحظات (اختياري)</label>
                                <input type="text" name="note" className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 dark:text-white rounded-xl px-4 py-3 font-bold outline-none" placeholder="اكتب تفاصيل إضافية..." />
                            </div>
                            <div className="flex items-center gap-2 mt-2 bg-indigo-50 dark:bg-slate-700 p-3 rounded-xl border border-indigo-100 dark:border-slate-600">
                                <input type="checkbox" id="recurring" name="recurring" className="w-5 h-5 accent-primary rounded cursor-pointer" />
                                <label htmlFor="recurring" className="text-sm font-bold text-primary dark:text-indigo-300 cursor-pointer">تكرار شهرياً تلقائياً (اشتراك / راتب)</label>
                            </div>
                            <button type="submit" className="w-full bg-primary text-white font-black py-4 rounded-xl shadow-lg mt-4 hover:bg-indigo-700 transition">حفظ العملية</button>
                        </form>
                    </div>
                )}

                {viewState === 'settings' && (
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700">
                        <h2 className="font-black text-xl mb-6 text-dark dark:text-white">الإعدادات</h2>

                        <div className="space-y-6">
                            <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-600">
                                <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-3 text-sm"><i className="fas fa-coins text-yellow-500 ml-1"></i> العملات المدعومة</h3>
                                <div className="flex flex-wrap gap-2 mb-3">
                                    {data.settings.currencies.map(c => (
                                        <span key={c} className="bg-white dark:bg-slate-700 px-3 py-1 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-600 shadow-sm flex items-center gap-2">
                                            {c} <i onClick={() => removeCurrency(c)} className="fas fa-times text-danger cursor-pointer hover:scale-110"></i>
                                        </span>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <input type="text" value={newCurrencyInput} onChange={(e)=>setNewCurrencyInput(e.target.value)} placeholder="إضافة عملة..." className="flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 dark:text-white rounded-xl px-3 py-2 text-sm outline-none" />
                                    <button onClick={addCurrency} className="bg-primary text-white px-4 rounded-xl font-bold"><i className="fas fa-plus"></i></button>
                                </div>
                            </div>

                            <div className="bg-rose-50 dark:bg-rose-900/10 p-4 rounded-2xl border border-rose-100 dark:border-rose-900/30">
                                <h3 className="font-bold text-danger dark:text-rose-400 mb-3 text-sm"><i className="fas fa-arrow-down ml-1"></i> تصنيفات المصروفات</h3>
                                <div className="flex flex-wrap gap-2 mb-3">
                                    {data.settings.cats.expense.map(c => (
                                        <span key={c} className="bg-white dark:bg-slate-700 px-3 py-1 rounded-lg text-xs font-bold border border-rose-200 dark:border-rose-800 shadow-sm flex items-center gap-2">
                                            {c} <i onClick={() => removeCategory('expense', c)} className="fas fa-times text-danger cursor-pointer hover:scale-110"></i>
                                        </span>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <input type="text" value={newExpCatInput} onChange={(e)=>setNewExpCatInput(e.target.value)} placeholder="إضافة تصنيف مصروف..." className="flex-1 bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 dark:text-white rounded-xl px-3 py-2 text-sm outline-none" />
                                    <button onClick={()=>addCategory('expense')} className="bg-danger text-white px-4 rounded-xl font-bold"><i className="fas fa-plus"></i></button>
                                </div>
                            </div>

                            <div className="bg-emerald-50 dark:bg-emerald-900/10 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900/30">
                                <h3 className="font-bold text-secondary dark:text-emerald-400 mb-3 text-sm"><i className="fas fa-arrow-up ml-1"></i> تصنيفات الدخل</h3>
                                <div className="flex flex-wrap gap-2 mb-3">
                                    {data.settings.cats.income.map(c => (
                                        <span key={c} className="bg-white dark:bg-slate-700 px-3 py-1 rounded-lg text-xs font-bold border border-emerald-200 dark:border-emerald-800 shadow-sm flex items-center gap-2">
                                            {c} <i onClick={() => removeCategory('income', c)} className="fas fa-times text-danger cursor-pointer hover:scale-110"></i>
                                        </span>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <input type="text" value={newIncCatInput} onChange={(e)=>setNewIncCatInput(e.target.value)} placeholder="إضافة تصنيف دخل..." className="flex-1 bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 dark:text-white rounded-xl px-3 py-2 text-sm outline-none" />
                                    <button onClick={()=>addCategory('income')} className="bg-secondary text-white px-4 rounded-xl font-bold"><i className="fas fa-plus"></i></button>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-slate-100 dark:border-slate-700 space-y-3">
                                <h3 className="font-bold text-slate-500 dark:text-slate-400 mb-2">إدارة البيانات</h3>
                                <button onClick={exportData} className="w-full bg-indigo-50 dark:bg-indigo-900/30 text-primary dark:text-indigo-400 font-bold py-3 rounded-xl hover:bg-indigo-100 transition flex items-center justify-center">
                                    <i className="fas fa-download ml-2"></i> حفظ نسخة احتياطية (تصدير)
                                </button>
                                <input type="file" accept=".json" ref={fileInputRef} onChange={importData} className="hidden" />
                                <button onClick={() => fileInputRef.current.click()} className="w-full bg-emerald-50 dark:bg-emerald-900/30 text-secondary dark:text-emerald-400 font-bold py-3 rounded-xl hover:bg-emerald-100 transition flex items-center justify-center">
                                    <i className="fas fa-upload ml-2"></i> استعادة البيانات (استيراد)
                                </button>
                                <button onClick={() => { if(window.confirm('⚠️ سيتم مسح جميع البيانات نهائياً. هل أنت متأكد؟')) { localStorage.removeItem('smart_acc_pro_v4'); window.location.reload(); } }} className="w-full bg-red-50 dark:bg-rose-900/30 text-danger dark:text-rose-400 font-bold py-3 rounded-xl hover:bg-red-100 transition flex items-center justify-center mt-6">
                                    <i className="fas fa-trash-alt ml-2"></i> مسح جميع البيانات
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            <nav className="fixed bottom-0 left-0 w-full bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 pb-safe z-50 transition-colors">
                <div className="max-w-md mx-auto flex justify-around items-center p-2 relative">
                    <button onClick={() => setView('dashboard')} className={`p-3 transition ${viewState === 'dashboard' ? 'text-primary' : 'text-slate-400'}`}>
                        <i className="fas fa-chart-pie text-xl block mb-1"></i><span className="text-[10px] font-bold">الرئيسية</span>
                    </button>
                    <button onClick={() => setView('history')} className={`p-3 transition ${viewState === 'history' ? 'text-primary' : 'text-slate-400'}`}>
                        <i className="fas fa-history text-xl block mb-1"></i><span className="text-[10px] font-bold">السجل</span>
                    </button>
                    <div className="relative -top-6 mx-2">
                        <button onClick={() => setView('add')} className="w-14 h-14 bg-primary text-white rounded-full shadow-lg shadow-indigo-300 dark:shadow-none flex items-center justify-center text-2xl hover:bg-indigo-700 hover:scale-105 transition duration-300">
                            <i className="fas fa-plus"></i>
                        </button>
                    </div>
                    <button onClick={() => setView('settings')} className={`p-3 transition ${viewState === 'settings' ? 'text-primary' : 'text-slate-400'}`}>
                        <i className="fas fa-cog text-xl block mb-1"></i><span className="text-[10px] font-bold">الإعدادات</span>
                    </button>
                </div>
            </nav>
        </div>
    );
};

export default App;
