const NEXT: Record<string, readonly string[]> = {
  pending: ['paid', 'shipped', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: ['delivered'],
};

export const nextStatuses = (status: string): readonly string[] => NEXT[status] ?? [];
