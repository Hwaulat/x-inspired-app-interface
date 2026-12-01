export type TransactionType = "income" | "expense" | "transfer";
export type AccountType = "bank" | "cash" | "ewallet" | "credit_card";

export type Database = {
  public: {
    Tables: {
      accounts: {
        Row: {
          id: number;
          user_id: string;
          name: string;
          type: AccountType;
          subtitle: string;
          initial_balance: number;
          current_balance: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: never;
          user_id?: string;
          name: string;
          type: AccountType;
          subtitle?: string;
          initial_balance?: number;
          current_balance?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          name?: string;
          type?: AccountType;
          subtitle?: string;
          initial_balance?: number;
          current_balance?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: number;
          user_id: string;
          type: TransactionType;
          account_id: number;
          destination_account_id: number | null;
          category: string;
          amount: number;
          note: string;
          occurred_on: string;
          receipt_name: string | null;
          created_at: string;
        };
        Insert: {
          id?: never;
          user_id?: string;
          type: TransactionType;
          account_id: number;
          destination_account_id?: number | null;
          category: string;
          amount: number;
          note: string;
          occurred_on?: string;
          receipt_name?: string | null;
          created_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          type?: TransactionType;
          account_id?: number;
          destination_account_id?: number | null;
          category?: string;
          amount?: number;
          note?: string;
          occurred_on?: string;
          receipt_name?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_destination_account_id_fkey";
            columns: ["destination_account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      budgets: {
        Row: {
          id: number;
          user_id: string;
          name: string;
          subtitle: string;
          limit_amount: number;
          icon: string;
          color: string;
          created_at: string;
        };
        Insert: {
          id?: never;
          user_id?: string;
          name: string;
          subtitle?: string;
          limit_amount: number;
          icon?: string;
          color?: string;
          created_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          name?: string;
          subtitle?: string;
          limit_amount?: number;
          icon?: string;
          color?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};
