import { motion } from "framer-motion";
import { useFinanceData } from "@/hooks/use-finance";
import { formatCurrency, cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { Coffee, Home, ShoppingBag, ArrowUpRight, ArrowDownRight, Tag, Loader2, Trash2 } from "lucide-react";
import { useState } from "react";

export function History() {
  const { transactionsQuery, deleteTransaction } = useFinanceData();
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const getIcon = (category: string) => {
    const c = category.toLowerCase();
    if (c.includes('food') || c.includes('coffee')) return Coffee;
    if (c.includes('rent') || c.includes('home')) return Home;
    if (c.includes('shopping')) return ShoppingBag;
    return Tag;
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await deleteTransaction({ id });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="pb-32 min-h-screen px-4 pt-6 max-w-md mx-auto"
    >
      <header className="mb-6">
        <h1 className="text-2xl font-display font-bold">Transactions</h1>
        <p className="text-sm text-muted-foreground">Your recent financial activity</p>
      </header>

      {transactionsQuery.isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-3">
          {transactionsQuery.data?.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                <ListOrdered className="w-8 h-8 opacity-50" />
              </div>
              <p>No transactions found.</p>
            </div>
          ) : (
            transactionsQuery.data?.map((tx) => {
              const Icon = getIcon(tx.category);
              const isIncome = tx.type === 'income';
              
              return (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  key={tx.id}
                  className="glass-panel p-4 rounded-2xl flex items-center group relative overflow-hidden"
                >
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center mr-4 shrink-0",
                    isIncome ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                  )}>
                    <Icon className="w-6 h-6" />
                  </div>
                  
                  <div className="flex-1 min-w-0 mr-4">
                    <h3 className="font-semibold text-white truncate">{tx.category}</h3>
                    <p className="text-xs text-muted-foreground truncate">
                      {tx.description || format(parseISO(tx.date), "MMM d, yyyy")}
                    </p>
                  </div>
                  
                  <div className="text-right shrink-0 pr-10">
                    <p className={cn(
                      "font-bold font-display",
                      isIncome ? "text-success" : "text-white"
                    )}>
                      {isIncome ? "+" : "-"}{formatCurrency(tx.amount)}
                    </p>
                  </div>

                  <button 
                    onClick={() => handleDelete(tx.id)}
                    disabled={deletingId === tx.id}
                    className="absolute right-0 top-0 bottom-0 w-12 flex items-center justify-center bg-destructive/10 text-destructive opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                  >
                    {deletingId === tx.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  </button>
                </motion.div>
              );
            })
          )}
        </div>
      )}
    </motion.div>
  );
}

// Ensure ListOrdered is imported if used in empty state
import { ListOrdered } from "lucide-react";
