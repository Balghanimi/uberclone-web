import React, { createContext, useContext, useState, useEffect } from 'react';
import { createDemoUsers } from '../utils/createDemoUsers';

const AuthContext = createContext();

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load user from localStorage on app start
  useEffect(() => {
    try {
      // Initialize demo users if none exist
      createDemoUsers();
      
      const savedUser = localStorage.getItem('currentUser');
      if (savedUser) {
        const userData = JSON.parse(savedUser);
        // Validate user data structure
        if (userData.id && userData.email && userData.name) {
          setUser(userData);
        } else {
          localStorage.removeItem('currentUser');
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      localStorage.removeItem('currentUser');
    } finally {
      setLoading(false);
    }
  }, []);

  // Helper function to get all users from localStorage
  const getAllUsers = () => {
    try {
      const users = localStorage.getItem('users');
      return users ? JSON.parse(users) : [];
    } catch {
      return [];
    }
  };

  // Helper function to save users to localStorage
  const saveAllUsers = (users) => {
    localStorage.setItem('users', JSON.stringify(users));
  };

  // Helper function to generate user ID
  const generateUserId = () => {
    return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  };

  // Register function
  const register = async (userData) => {
    setError('');
    setLoading(true);

    try {
      const { name, email, phone, password, userType = 'passenger' } = userData;

      // Validation
      if (!name || !email || !phone || !password) {
        throw new Error('جميع الحقول مطلوبة');
      }

      if (password.length < 6) {
        throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      }

      if (!/^\S+@\S+\.\S+$/.test(email)) {
        throw new Error('البريد الإلكتروني غير صحيح');
      }

      if (!/^07\d{9}$/.test(phone)) {
        throw new Error('رقم الهاتف يجب أن يبدأ بـ 07 ويحتوي على 11 رقم');
      }

      const allUsers = getAllUsers();

      // Check if user already exists
      const existingUser = allUsers.find(u => u.email === email || u.phone === phone);
      if (existingUser) {
        throw new Error('المستخدم موجود بالفعل بهذا البريد الإلكتروني أو رقم الهاتف');
      }

      // Create new user
      const newUser = {
        id: generateUserId(),
        name: name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        userType, // 'driver' or 'passenger'
        createdAt: new Date().toISOString(),
        verified: false,
        rating: 0,
        tripsCount: 0,
        avatar: null
      };

      // Save to users list
      allUsers.push(newUser);
      saveAllUsers(allUsers);

      // Set current user (exclude password from stored data)
      const userForStorage = { ...newUser };
      localStorage.setItem('currentUser', JSON.stringify(userForStorage));
      setUser(userForStorage);

      setLoading(false);
      return { success: true, user: userForStorage };

    } catch (error) {
      setError(error.message);
      setLoading(false);
      return { success: false, error: error.message };
    }
  };

  // Login function
  const login = async (credentials) => {
    setError('');
    setLoading(true);

    try {
      const { email, password } = credentials;

      if (!email || !password) {
        throw new Error('البريد الإلكتروني وكلمة المرور مطلوبان');
      }

      const allUsers = getAllUsers();
      
      // Find user by email or phone
      const foundUser = allUsers.find(u => 
        u.email === email.toLowerCase().trim() || u.phone === email.trim()
      );

      if (!foundUser) {
        throw new Error('البريد الإلكتروني أو رقم الهاتف غير موجود');
      }

      // For demo purposes, we'll accept any password for existing users
      // In a real app, you'd hash and compare passwords
      if (password.length < 3) {
        throw new Error('كلمة المرور غير صحيحة');
      }

      // Update last login
      foundUser.lastLogin = new Date().toISOString();
      const userIndex = allUsers.findIndex(u => u.id === foundUser.id);
      allUsers[userIndex] = foundUser;
      saveAllUsers(allUsers);

      // Set current user
      localStorage.setItem('currentUser', JSON.stringify(foundUser));
      setUser(foundUser);

      setLoading(false);
      return { success: true, user: foundUser };

    } catch (error) {
      setError(error.message);
      setLoading(false);
      return { success: false, error: error.message };
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('currentUser');
    setUser(null);
    setError('');
  };

  // Update user profile
  const updateProfile = async (updates) => {
    if (!user) return { success: false, error: 'غير مسجل دخول' };

    try {
      const allUsers = getAllUsers();
      const userIndex = allUsers.findIndex(u => u.id === user.id);
      
      if (userIndex === -1) {
        throw new Error('المستخدم غير موجود');
      }

      // Validate updates
      if (updates.email && !/^\S+@\S+\.\S+$/.test(updates.email)) {
        throw new Error('البريد الإلكتروني غير صحيح');
      }

      if (updates.phone && !/^07\d{9}$/.test(updates.phone)) {
        throw new Error('رقم الهاتف غير صحيح');
      }

      // Check for duplicate email/phone
      if (updates.email || updates.phone) {
        const duplicate = allUsers.find(u => 
          u.id !== user.id && 
          (u.email === updates.email || u.phone === updates.phone)
        );
        if (duplicate) {
          throw new Error('البريد الإلكتروني أو رقم الهاتف مستخدم بالفعل');
        }
      }

      // Update user
      const updatedUser = {
        ...allUsers[userIndex],
        ...updates,
        updatedAt: new Date().toISOString()
      };

      allUsers[userIndex] = updatedUser;
      saveAllUsers(allUsers);

      // Update current user
      localStorage.setItem('currentUser', JSON.stringify(updatedUser));
      setUser(updatedUser);

      return { success: true, user: updatedUser };

    } catch (error) {
      setError(error.message);
      return { success: false, error: error.message };
    }
  };

  // Get user by ID
  const getUserById = (userId) => {
    const allUsers = getAllUsers();
    return allUsers.find(u => u.id === userId);
  };

  // Check if user is authenticated
  const isAuthenticated = !!user;

  // Check if user is driver
  const isDriver = user?.userType === 'driver';

  // Check if user is passenger
  const isPassenger = user?.userType === 'passenger';

  const value = {
    user,
    loading,
    error,
    register,
    login,
    logout,
    updateProfile,
    getUserById,
    isAuthenticated,
    isDriver,
    isPassenger,
    setError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
