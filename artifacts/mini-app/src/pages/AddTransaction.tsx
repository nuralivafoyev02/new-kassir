import { useState } from "react";
import { motion } from "framer-motion";
import { useFinanceData } from "@/hooks/use-finance";
import { cn } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight, Loader2, Save } from "lucide-react";
import { CreateTransactionBodyType } from "@workspace/api-client-react";
import { useLocation } from "wouter";

export function AddTransaction() {
  const [, setLocation] = useLocation();
  const { createTransaction, isCreating, telegramId, categoriesQuery } = useFinanceData();
  
  const [type, setType] = useState<CreateTransactionBodyType>('expense');
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);

  const filteredCategories = categoriesQuery.data?.filter(c => c.type === type || c.type === 'both') || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount)) || !category) return;

    try {
      await createTransaction({
        data: {
          telegramId,
          amount: Number(amount),
          type,
          category,
          description: description || null,
          date: new Date(date).toISOString(),
        }
      });
      setLocation("/");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      className="pb-32 min-h-screen px-4 pt-6 max-w-md mx-auto"
    >
      <header className="mb-8">
        <h1 className="text-2xl font-display font-bold">New Record</h1>
        <p className="text-sm text-muted-foreground">Track your flow</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Type Toggle */}
        <div className="glass-panel p-1.5 rounded-2xl flex">
          <button
            type="button"
            onClick={() => { setType('expense'); setCategory(''); }}
            className={cn(
              "flex-1 py-3 rounded-xl font-semibold text-sm transition-all flex items-center justify-center",
              type === 'expense' 
                ? "bg-destructive text-white shadow-lg shadow-destructive/25" 
                : "text-muted-foreground hover:bg-white/5"
            )}
          >
            <ArrowUpRight className="w-4 h-4 mr-2" /> Expense
          </button>
          <button
            type="button"
            onClick={() => { setType('income'); setCategory(''); }}
            className={cn(
              "flex-1 py-3 rounded-xl font-semibold text-sm transition-all flex items-center justify-center",
              type === 'income' 
                ? "bg-success text-white shadow-lg shadow-success/25" 
                : "text-muted-foreground hover:bg-white/5"
            )}
          >
            <ArrowDownRight className="w-4 h-4 mr-2" /> Income
          </button>
        </div>

        {/* Amount Input */}
        <div className="text-center py-6">
          <p className="text-sm text-muted-foreground mb-2 uppercase tracking-widest font-medium">Amount</p>
          <div className="flex items-center justify-center text-5xl font-display font-bold text-white">
            <span className="text-muted-foreground mr-1">$</span>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="bg-transparent outline-none w-full max-w-[200px] text-center placeholder:text-white/20"
              required
              autoFocus
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-white/50 uppercase tracking-wider mb-2 pl-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-4 text-white appearance-none outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              required
            >
              <option value="" disabled className="bg-background">Select Category</option>
              {filteredCategories.map(cat => (
                <option key={cat.id} value={cat.name} className="bg-background">{cat.name}</option>
              ))}
              {filteredCategories.length === 0 && (
                <>
                  <option value="Food" className="bg-background">Food</option>
                  <option value="Transport" className="bg-background">Transport</option>
                  <option value="Salary" className="bg-background">Salary</option>
                  <option value="Other" className="bg-background">Other</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-white/50 uppercase tracking-wider mb-2 pl-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-4 text-white outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all [color-scheme:dark]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-white/50 uppercase tracking-wider mb-2 pl-1">Note (Optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What was this for?"
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-4 text-white placeholder:text-white/20 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isCreating || !amount || !category}
          className="w-full mt-8 py-4 rounded-2xl font-bold text-lg bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/40 active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center"
        >
          {isCreating ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Save className="w-5 h-5 mr-2" /> Save Transaction</>}
        </button>
      </form>
    </motion.div>
  );
}
