import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetMe,
  useGetTransactionSummary,
  useGetMonthlyStats,
  useGetCategoryBreakdown,
  useListTransactions,
  useCreateTransaction,
  useDeleteTransaction,
  useListCategories,
  useGetPremiumStatus,
  useSubscribePremium,
  getGetTransactionSummaryQueryKey,
  getListTransactionsQueryKey,
  getGetMonthlyStatsQueryKey,
  getGetCategoryBreakdownQueryKey,
  getGetMeQueryKey,
  getGetPremiumStatusQueryKey,
  CreateTransactionBody
} from "@workspace/api-client-react";
import { useTelegram } from "./use-telegram";

export function useFinanceData() {
  const { telegramId, hapticSuccess, hapticError } = useTelegram();
  const queryClient = useQueryClient();

  const userQuery = useGetMe({ telegramId }, { query: { enabled: !!telegramId, retry: false } });
  
  const summaryQuery = useGetTransactionSummary(
    { telegramId }, 
    { query: { enabled: !!telegramId } }
  );

  const monthlyStatsQuery = useGetMonthlyStats(
    { telegramId }, 
    { query: { enabled: !!telegramId } }
  );

  const categoryStatsQuery = useGetCategoryBreakdown(
    { telegramId }, 
    { query: { enabled: !!telegramId } }
  );

  const transactionsQuery = useListTransactions(
    { telegramId }, 
    { query: { enabled: !!telegramId } }
  );

  const categoriesQuery = useListCategories({ query: { enabled: true } });

  const premiumStatusQuery = useGetPremiumStatus(
    { telegramId },
    { query: { enabled: !!telegramId } }
  );

  const createMutation = useCreateTransaction({
    mutation: {
      onSuccess: () => {
        hapticSuccess();
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTransactionSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMonthlyStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetCategoryBreakdownQueryKey() });
      },
      onError: () => hapticError(),
    }
  });

  const deleteMutation = useDeleteTransaction({
    mutation: {
      onSuccess: () => {
        hapticSuccess();
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTransactionSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMonthlyStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetCategoryBreakdownQueryKey() });
      },
      onError: () => hapticError(),
    }
  });

  const subscribeMutation = useSubscribePremium({
    mutation: {
      onSuccess: () => {
        hapticSuccess();
        queryClient.invalidateQueries({ queryKey: getGetPremiumStatusQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      },
      onError: () => hapticError(),
    }
  });

  return {
    telegramId,
    userQuery,
    summaryQuery,
    monthlyStatsQuery,
    categoryStatsQuery,
    transactionsQuery,
    categoriesQuery,
    premiumStatusQuery,
    createTransaction: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    deleteTransaction: deleteMutation.mutateAsync,
    subscribePremium: subscribeMutation.mutateAsync,
    isSubscribing: subscribeMutation.isPending,
  };
}
