import { motion } from "framer-motion";
import { useFinanceData } from "@/hooks/use-finance";
import { formatCurrency, cn } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight, Crown, Loader2, Sparkles, TrendingUp, Wallet } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { format, parseISO } from "date-fns";

const PIE_COLORS = ['#00F0FF', '#3B82F6', '#2563EB', '#4F46E5', '#7C3AED', '#9333EA'];

export function Dashboard() {
  const { 
    userQuery, 
    summaryQuery, 
    monthlyStatsQuery, 
    categoryStatsQuery,
    premiumStatusQuery,
    subscribePremium,
    isSubscribing,
    telegramId
  } = useFinanceData();

  const isPremium = premiumStatusQuery.data?.isPremium ?? false;

  const handleSubscribe = async () => {
    try {
      await subscribePremium({ data: { telegramId, plan: "1month" } });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="pb-32 min-h-screen px-4 pt-6 max-w-md mx-auto"
    >
      <header className="flex items-center justify-between mb-8">
        <div>
          <p className="text-sm text-muted-foreground font-medium">Good morning,</p>
          <h1 className="text-2xl font-display font-bold">
            {userQuery.data?.firstName || "Investor"}
            {isPremium && <Crown className="inline-block w-5 h-5 text-accent ml-2 mb-1" />}
          </h1>
        </div>
        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center border border-white/5">
          <Wallet className="w-5 h-5 text-primary" />
        </div>
      </header>

      {summaryQuery.isLoading ? (
        <div className="h-40 glass-panel rounded-3xl flex items-center justify-center mb-6">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-6 mb-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
          
          <p className="text-sm font-medium text-white/60 mb-1">Total Balance</p>
          <h2 className="text-4xl font-display font-bold text-glow mb-6">
            {formatCurrency(summaryQuery.data?.balance || 0)}
          </h2>

          <div className="flex gap-4">
            <div className="flex-1 bg-white/5 rounded-2xl p-3 flex items-center border border-white/5">
              <div className="w-8 h-8 rounded-full bg-success/20 flex items-center justify-center mr-3">
                <ArrowDownRight className="w-4 h-4 text-success" />
              </div>
              <div>
                <p className="text-[10px] text-white/50 font-medium uppercase tracking-wider">Income</p>
                <p className="text-sm font-bold text-white">{formatCurrency(summaryQuery.data?.totalIncome || 0)}</p>
              </div>
            </div>
            
            <div className="flex-1 bg-white/5 rounded-2xl p-3 flex items-center border border-white/5">
              <div className="w-8 h-8 rounded-full bg-destructive/20 flex items-center justify-center mr-3">
                <ArrowUpRight className="w-4 h-4 text-destructive" />
              </div>
              <div>
                <p className="text-[10px] text-white/50 font-medium uppercase tracking-wider">Expense</p>
                <p className="text-sm font-bold text-white">{formatCurrency(summaryQuery.data?.totalExpense || 0)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Section */}
      <div className="mb-6 relative">
        <h3 className="text-lg font-display font-bold mb-4 flex items-center">
          <TrendingUp className="w-5 h-5 mr-2 text-primary" /> Analytics
        </h3>

        {!isPremium && (
          <div className="absolute inset-0 z-10 top-10 rounded-3xl overflow-hidden">
            <div className="absolute inset-0 bg-background/40 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center border border-white/10 rounded-3xl shadow-2xl">
              <Crown className="w-12 h-12 text-accent mb-4" />
              <h4 className="text-xl font-display font-bold mb-2">Premium Analytics</h4>
              <p className="text-sm text-muted-foreground mb-6">Unlock deep insights into your spending habits and category breakdowns.</p>
              <button 
                onClick={handleSubscribe}
                disabled={isSubscribing}
                className="w-full py-3.5 rounded-xl font-semibold bg-gradient-to-r from-accent to-primary text-white shadow-lg shadow-primary/25 hover:shadow-primary/40 active:scale-[0.98] transition-all flex items-center justify-center"
              >
                {isSubscribing ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Sparkles className="w-4 h-4 mr-2" /> Upgrade Now</>}
              </button>
            </div>
          </div>
        )}

        <div className={cn("space-y-4", !isPremium && "opacity-30 pointer-events-none")}>
          <div className="glass-panel rounded-3xl p-5 h-64">
            <p className="text-sm font-medium text-white/60 mb-4">Cash Flow (6 Mo)</p>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyStatsQuery.data || []}>
                <XAxis 
                  dataKey="month" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 12 }} 
                  tickFormatter={(val) => {
                    try { return format(parseISO(val + "-01"), "MMM"); } catch { return val; }
                  }}
                />
                <RechartsTooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  contentStyle={{ backgroundColor: 'hsl(222 47% 8%)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="income" fill="hsl(142 71% 45%)" radius={[4, 4, 0, 0]} maxBarSize={12} />
                <Bar dataKey="expense" fill="hsl(348 83% 55%)" radius={[4, 4, 0, 0]} maxBarSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-panel rounded-3xl p-5 h-64 flex flex-col">
            <p className="text-sm font-medium text-white/60 mb-0">Top Categories</p>
            <div className="flex-1 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryStatsQuery.data || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={5}
                    dataKey="total"
                    stroke="none"
                  >
                    {(categoryStatsQuery.data || []).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(222 47% 8%)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              {(!categoryStatsQuery.data || categoryStatsQuery.data.length === 0) && (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
                  No data yet
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
