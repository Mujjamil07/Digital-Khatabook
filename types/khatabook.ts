export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  currentBusinessId?: string;
  ownedBusinesses?: string[];
  partnerBusinesses?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Business {
  id: string;
  name: string;
  createdBy: string;
  inviteCode: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
  owners?: string[];
}

export interface Transaction {
  id: string;
  businessId: string;
  customerId: string;
  amount: number;
  quantity?: number;
  type: 'credit' | 'debit';
  description?: string;
  date?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  businessId: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  balance?: number;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  businessId: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'customer_added' | 'customer_updated' | 'transaction_added';
  createdBy: string;
  createdAt: string;
  read: boolean;
}

export interface UserBusiness {
  businessId: string;
  businessName: string;
  role: 'owner' | 'partner';
  isActive: boolean;
}
