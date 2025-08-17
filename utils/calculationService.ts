import { Transaction, Customer } from '@/types/khatabook';

export interface CalculationResult {
  unitAmount: number;
  quantity: number;
  totalAmount: number;
  tax?: number;
  discount?: number;
  finalAmount: number;
}

export interface AutoCalculationSettings {
  enableAutoTax: boolean;
  taxPercentage: number;
  enableAutoDiscount: boolean;
  discountPercentage: number;
  roundToNearest: number; // 0.01, 0.1, 1, 5, 10
}

export class CalculationService {
  private static settings: AutoCalculationSettings = {
    enableAutoTax: false,
    taxPercentage: 18, // GST 18%
    enableAutoDiscount: false,
    discountPercentage: 0,
    roundToNearest: 0.01,
  };

  static updateSettings(newSettings: Partial<AutoCalculationSettings>) {
    this.settings = { ...this.settings, ...newSettings };
  }

  static getSettings(): AutoCalculationSettings {
    return { ...this.settings };
  }

  static calculateTransaction(
    unitAmount: number,
    quantity: number = 1,
    customSettings?: Partial<AutoCalculationSettings>
  ): CalculationResult {
    try {
      if (isNaN(unitAmount) || unitAmount <= 0) {
        throw new Error('Invalid unit amount: ' + unitAmount);
      }
      
      if (isNaN(quantity) || quantity <= 0) {
        throw new Error('Invalid quantity: ' + quantity);
      }
      
      const settings = { ...this.settings, ...customSettings };
      
      // Basic calculation
      const totalAmount = unitAmount * quantity;
    
    // Apply discount
    let discountAmount = 0;
    if (settings.enableAutoDiscount && settings.discountPercentage > 0) {
      discountAmount = (totalAmount * settings.discountPercentage) / 100;
    }
    
    const amountAfterDiscount = totalAmount - discountAmount;
    
    // Apply tax
    let taxAmount = 0;
    if (settings.enableAutoTax && settings.taxPercentage > 0) {
      taxAmount = (amountAfterDiscount * settings.taxPercentage) / 100;
    }
    
    const finalAmount = amountAfterDiscount + taxAmount;
    
    // Round to nearest
    const roundedAmount = this.roundToNearest(finalAmount, settings.roundToNearest);
    
    return {
      unitAmount,
      quantity,
      totalAmount,
      tax: taxAmount,
      discount: discountAmount,
      finalAmount: roundedAmount,
    };
    
    } catch (error) {
      console.error('Error in calculateTransaction:', error);
      throw error;
    }
  }

  static roundToNearest(amount: number, nearest: number): number {
    return Math.round(amount / nearest) * nearest;
  }

  static calculateCustomerBalance(transactions: Transaction[]): number {
    return transactions.reduce((balance, transaction) => {
      const amount = transaction.quantity 
        ? transaction.amount * transaction.quantity 
        : transaction.amount;
      
      return transaction.type === 'credit' 
        ? balance + amount 
        : balance - amount;
    }, 0);
  }

  static calculateInterest(
    principal: number,
    rate: number,
    days: number
  ): number {
    // Simple interest calculation: P * R * T / 100
    // Where T is in years (days/365)
    return (principal * rate * days) / (100 * 365);
  }

  static generatePaymentPlan(
    totalAmount: number,
    installments: number,
    interestRate: number = 0
  ): Array<{ installmentNumber: number; amount: number; dueDate: Date }> {
    const plan: Array<{ installmentNumber: number; amount: number; dueDate: Date }> = [];
    
    // Calculate monthly payment with interest
    const monthlyInterestRate = interestRate / 12 / 100;
    let monthlyPayment = totalAmount / installments;
    
    if (interestRate > 0) {
      monthlyPayment = (totalAmount * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, installments)) /
        (Math.pow(1 + monthlyInterestRate, installments) - 1);
    }
    
    for (let i = 1; i <= installments; i++) {
      const dueDate = new Date();
      dueDate.setMonth(dueDate.getMonth() + i);
      
      plan.push({
        installmentNumber: i,
        amount: this.roundToNearest(monthlyPayment, 0.01),
        dueDate,
      });
    }
    
    return plan;
  }

  static calculateBulkDiscount(
    quantity: number,
    unitPrice: number,
    discountTiers: Array<{ minQuantity: number; discountPercentage: number }>
  ): { discountPercentage: number; discountAmount: number; finalPrice: number } {
    // Sort tiers by minimum quantity in descending order
    const sortedTiers = discountTiers.sort((a, b) => b.minQuantity - a.minQuantity);
    
    // Find applicable tier
    const applicableTier = sortedTiers.find(tier => quantity >= tier.minQuantity);
    
    if (!applicableTier) {
      return {
        discountPercentage: 0,
        discountAmount: 0,
        finalPrice: unitPrice * quantity,
      };
    }
    
    const totalAmount = unitPrice * quantity;
    const discountAmount = (totalAmount * applicableTier.discountPercentage) / 100;
    
    return {
      discountPercentage: applicableTier.discountPercentage,
      discountAmount,
      finalPrice: totalAmount - discountAmount,
    };
  }

  static formatCurrency(amount: number, currency: string = '₹'): string {
    return `${currency}${amount.toLocaleString('en-IN', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })}`;
  }

  static calculateTotalsByType(transactions: Transaction[]): {
    totalCredit: number;
    totalDebit: number;
    netAmount: number;
    transactionCount: number;
  } {
    const totals = transactions.reduce(
      (acc, transaction) => {
        const amount = transaction.quantity 
          ? transaction.amount * transaction.quantity 
          : transaction.amount;
        
        if (transaction.type === 'credit') {
          acc.totalCredit += amount;
        } else {
          acc.totalDebit += amount;
        }
        
        acc.transactionCount++;
        return acc;
      },
      { totalCredit: 0, totalDebit: 0, transactionCount: 0 }
    );
    
    return {
      ...totals,
      netAmount: totals.totalCredit - totals.totalDebit,
    };
  }
}