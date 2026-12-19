export interface MessageBudget {
  spend(ipHash: string): Promise<void>;
}
