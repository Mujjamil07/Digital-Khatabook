import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot,
  doc,
  getDoc
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User, Business } from '@/types/khatabook';

interface BusinessOwner {
  id: string;
  name: string;
  email: string;
}

export const useBusinessOwners = (business: Business | null) => {
  const [owners, setOwners] = useState<BusinessOwner[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!business?.owners || business.owners.length === 0) {
      setOwners([]);
      setLoading(false);
      return;
    }

    console.log('useBusinessOwners: Loading owners for business:', business.id);
    console.log('useBusinessOwners: Owner IDs:', business.owners);

    // Fetch owners data individually since Firestore 'in' query has limitations
    const fetchOwners = async () => {
      try {
        setLoading(true);
        const ownersData: BusinessOwner[] = [];
        
        for (const ownerId of business.owners || []) {
          const userDoc = await getDoc(doc(db, 'users', ownerId));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            ownersData.push({
              id: userDoc.id,
              name: userData.name || 'Unknown',
              email: userData.email || ''
            });
          } else {
            console.warn('useBusinessOwners: User not found:', ownerId);
          }
        }
        
        console.log('useBusinessOwners: Loaded owners:', ownersData);
        setOwners(ownersData);
        setLoading(false);
      } catch (error) {
        console.error('useBusinessOwners: Error loading owners:', error);
        setLoading(false);
      }
    };

    fetchOwners();
  }, [business?.owners, business?.id]);

  const getOwnerName = (ownerId: string, currentUserId?: string): string => {
    if (ownerId === currentUserId) return 'You';
    
    const owner = owners.find(o => o.id === ownerId);
    return owner?.name || 'Unknown Owner';
  };

  const getOwnerEmail = (ownerId: string): string => {
    const owner = owners.find(o => o.id === ownerId);
    return owner?.email || '';
  };

  return {
    owners,
    loading,
    getOwnerName,
    getOwnerEmail,
  };
};

