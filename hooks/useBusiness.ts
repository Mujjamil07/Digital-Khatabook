import { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs,
  setDoc, 
  updateDoc,
  arrayUnion,
  onSnapshot,
  query,
  where
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User, Business } from '@/types/khatabook';

export const useBusiness = (user: User | null, updateUserWithBusinessId?: (businessId: string, isOwner: boolean) => Promise<void>) => {
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user?.currentBusinessId) {
      setBusiness(null);
      setLoading(false);
      return;
    }

    // Set loading to true only when we start fetching
    setLoading(true);
    const businessRef = doc(db, 'businesses', user.currentBusinessId);
    
    const unsubscribe = onSnapshot(businessRef, (doc) => {
      if (doc.exists()) {
        const businessData = { ...doc.data(), id: doc.id } as Business;
        setBusiness(businessData);
      } else {
        setBusiness(null);
      }
      setLoading(false);
    }, (error) => {
      // Silent error handling for business loading
      setBusiness(null);
      setLoading(false);
    });

    return unsubscribe;
  }, [user?.currentBusinessId]);

  const generateInviteCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const createBusiness = async (name: string) => {
    if (!user) return { success: false, error: 'User not authenticated' };

    try {
      const businessId = `business_${Date.now()}`;
      const inviteCode = generateInviteCode();

      const businessData: Business = {
        id: businessId,
        name,
        inviteCode,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: user.id,
        owners: [user.id],
      };

      // Create business document
      await setDoc(doc(db, 'businesses', businessId), businessData);

      // Update user with new business
      if (updateUserWithBusinessId) {
        await updateUserWithBusinessId(businessId, true);
      }

      // Force immediate state update for optimistic UI
      setBusiness(businessData);

      return { success: true, businessId };
    } catch (error: any) {
      // Silent error handling for business creation
      return { success: false, error: error.message };
    }
  };

  const joinBusiness = async (inviteCode: string): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'User not authenticated' };

    try {
      // Find business by invite code
      const businessQuery = query(
        collection(db, 'businesses'),
        where('inviteCode', '==', inviteCode)
      );
      
      const businessSnapshot = await getDocs(businessQuery);
      
      if (businessSnapshot.empty) {
        return { success: false, error: 'Invalid invite code' };
      }

      const businessDoc = businessSnapshot.docs[0];
      const businessData = businessDoc.data() as Business;
      
      // Check if user is already in the business
      if (businessData.owners?.includes(user.id)) {
        // Update user's current business ID
        if (updateUserWithBusinessId) {
          await updateUserWithBusinessId(businessDoc.id, true);
        }
        
        return { success: true };
      }
      
      // Add user to business owners array
      const businessRef = doc(db, 'businesses', businessDoc.id);
      await updateDoc(businessRef, {
        owners: arrayUnion(user.id)
      });
      
      // Update user with business ID as owner (since they're joining as owner)
      if (updateUserWithBusinessId) {
        await updateUserWithBusinessId(businessDoc.id, true);
      }
      
      return { success: true };
    } catch (error: any) {
      // Silent error handling for business joining
      return { success: false, error: error.message };
    }
  };

  return {
    business,
    loading,
    createBusiness,
    joinBusiness,
  };
};