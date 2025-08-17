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
import { User } from '@/types/khatabook';

interface UserInfo {
  id: string;
  name: string;
  email: string;
}

export const useUserNames = (userIds: string[]) => {
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userIds || userIds.length === 0) {
      setUsers([]);
      setLoading(false);
      return;
    }

    // Remove duplicates and filter out empty strings
    const uniqueUserIds = [...new Set(userIds.filter(id => id && id.trim() !== ''))];
    
    if (uniqueUserIds.length === 0) {
      setUsers([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    // Firestore 'in' operator has a limit of 10 items, so we need to handle this
    const chunks = [];
    for (let i = 0; i < uniqueUserIds.length; i += 10) {
      chunks.push(uniqueUserIds.slice(i, i + 10));
    }

    const unsubscribeFunctions: (() => void)[] = [];
    let allUsersData: UserInfo[] = [];

    chunks.forEach((chunk, index) => {
      const unsubscribe = onSnapshot(
        query(
          collection(db, 'users'),
          where('__name__', 'in', chunk)
        ),
        (snapshot) => {
          const usersData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as UserInfo[];
          
          // Update the specific chunk data
          allUsersData = allUsersData.filter(u => !chunk.includes(u.id));
          allUsersData = [...allUsersData, ...usersData];
          
          setUsers([...allUsersData]);
          
          // Only set loading to false when all chunks are processed
          if (index === chunks.length - 1) {
            setLoading(false);
          }
        },
        (error) => {
          console.error('Error loading users:', error);
          setLoading(false);
        }
      );
      
      unsubscribeFunctions.push(unsubscribe);
    });

    return () => {
      unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
    };
  }, [JSON.stringify(userIds.sort())]);

  const getUserName = (userId: string, currentUserId?: string): string => {
    if (userId === currentUserId) return 'You';
    
    const user = users.find(u => u.id === userId);
    return user?.name || 'Unknown User';
  };

  const getUserEmail = (userId: string): string => {
    const user = users.find(u => u.id === userId);
    return user?.email || '';
  };

  return {
    users,
    loading,
    getUserName,
    getUserEmail,
  };
};
