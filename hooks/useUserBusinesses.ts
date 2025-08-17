import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot,
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User, Business, UserBusiness } from '@/types/khatabook';

export const useUserBusinesses = (user: User | null) => {
  const [userBusinesses, setUserBusinesses] = useState<UserBusiness[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setUserBusinesses([]);
      setLoading(false);
      return;
    }

    // Get all business IDs where user is involved
    const allBusinessIds = [
      ...(user.ownedBusinesses || []),
      ...(user.partnerBusinesses || [])
    ];

    if (allBusinessIds.length === 0) {
      setUserBusinesses([]);
      setLoading(false);
      return;
    }



    // Firestore 'in' operator has a limit of 10 items, so we need to handle this
    const chunks = [];
    for (let i = 0; i < allBusinessIds.length; i += 10) {
      chunks.push(allBusinessIds.slice(i, i + 10));
    }

    const unsubscribeFunctions: (() => void)[] = [];

    chunks.forEach((chunk) => {
      const unsubscribe = onSnapshot(
        query(
          collection(db, 'businesses'),
          where('__name__', 'in', chunk)
        ),
        (snapshot) => {
          const businesses = snapshot.docs.map(doc => {
            const businessData = doc.data() as Business;
            const isOwner = user.ownedBusinesses?.includes(doc.id) || false;
            const isActive = user.currentBusinessId === doc.id;
            
            return {
              businessId: doc.id,
              businessName: businessData.name,
              role: isOwner ? 'owner' as const : 'partner' as const,
              isActive
            };
          });
          
          // Update the state with all businesses from all chunks
          setUserBusinesses(prev => {
            const existing = prev.filter(b => !chunk.includes(b.businessId));
            const updated = [...existing, ...businesses];
            return updated;
          });
          setLoading(false);
        },
        (error) => {
          setLoading(false);
        }
      );
      
      unsubscribeFunctions.push(unsubscribe);
    });

    return () => {
      unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
    };
  }, [user?.id, user?.ownedBusinesses, user?.partnerBusinesses, user?.currentBusinessId]); // Add all user business-related fields as dependencies

  const switchToBusiness = async (businessId: string) => {
    if (!user) return { success: false, error: 'User not authenticated' };

    try {
      // Check if already on this business
      if (user.currentBusinessId === businessId) {
        return { success: true };
      }
      
      await updateDoc(doc(db, 'users', user.id), {
        currentBusinessId: businessId
      });
      
      // Update local state immediately for optimistic UI
      setUserBusinesses(prev => 
        prev.map(business => ({
          ...business,
          isActive: business.businessId === businessId
        }))
      );
      
      // Force a small delay to ensure the database update is processed
      await new Promise(resolve => setTimeout(resolve, 200));
      
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const getCurrentBusiness = () => {
    return userBusinesses.find(b => b.isActive);
  };

  const getOwnedBusinesses = () => {
    return userBusinesses.filter(b => b.role === 'owner');
  };

  const getPartnerBusinesses = () => {
    return userBusinesses.filter(b => b.role === 'partner');
  };

  return {
    userBusinesses,
    loading,
    switchToBusiness,
    getCurrentBusiness,
    getOwnedBusinesses,
    getPartnerBusinesses,
  };
};
