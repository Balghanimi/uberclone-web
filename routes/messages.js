const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Mock database - in production, replace with MongoDB/PostgreSQL
let messages = [];
let nextMessageId = 1;

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ error: 'Invalid token' });
  }
};

// Validation rules
const messageValidation = [
  body('receiverId').isInt().withMessage('Receiver ID must be a number'),
  body('tripId').trim().notEmpty().withMessage('Trip ID is required'),
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Message content must be between 1 and 1000 characters')
];

// Send message
router.post('/', authenticateToken, messageValidation, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { receiverId, tripId, content } = req.body;
    const senderId = req.user.userId;

    // Check if user is trying to send message to themselves
    if (senderId === receiverId) {
      return res.status(400).json({ error: 'Cannot send message to yourself' });
    }

    const newMessage = {
      id: nextMessageId++,
      senderId,
      receiverId: parseInt(receiverId),
      tripId,
      content: content.trim(),
      timestamp: new Date().toISOString(),
      read: false,
      status: 'sent' // sent, delivered, read
    };

    messages.push(newMessage);

    // In a real app, you would emit this to the receiver via WebSocket
    // For now, we'll just return the message

    res.status(201).json({
      message: 'Message sent successfully',
      data: newMessage
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get messages for a specific conversation
router.get('/conversation/:tripId/:otherUserId', authenticateToken, (req, res) => {
  try {
    const { tripId, otherUserId } = req.params;
    const userId = req.user.userId;
    const otherUserIdInt = parseInt(otherUserId);

    // Get all messages for this conversation
    const conversationMessages = messages.filter(msg => 
      msg.tripId === tripId && 
      ((msg.senderId === userId && msg.receiverId === otherUserIdInt) ||
       (msg.senderId === otherUserIdInt && msg.receiverId === userId))
    );

    // Sort by timestamp (oldest first)
    conversationMessages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Mark messages as read if they were sent to the current user
    conversationMessages.forEach(msg => {
      if (msg.receiverId === userId && !msg.read) {
        msg.read = true;
        msg.status = 'read';
      }
    });

    res.json({
      messages: conversationMessages,
      total: conversationMessages.length
    });

  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all conversations for a user
router.get('/conversations', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const conversations = new Map();

    // Get all messages involving the user
    const userMessages = messages.filter(msg => 
      msg.senderId === userId || msg.receiverId === userId
    );

    // Group messages by conversation
    userMessages.forEach(msg => {
      const otherUserId = msg.senderId === userId ? msg.receiverId : msg.senderId;
      const conversationKey = `${Math.min(userId, otherUserId)}_${Math.max(userId, otherUserId)}_${msg.tripId}`;

      if (!conversations.has(conversationKey)) {
        conversations.set(conversationKey, {
          tripId: msg.tripId,
          otherUserId,
          otherUserName: `User ${otherUserId}`, // In real app, fetch from user service
          lastMessage: msg,
          unreadCount: 0,
          messages: []
        });
      }

      const conversation = conversations.get(conversationKey);
      conversation.messages.push(msg);

      // Update last message if this is newer
      if (new Date(msg.timestamp) > new Date(conversation.lastMessage.timestamp)) {
        conversation.lastMessage = msg;
      }

      // Count unread messages
      if (msg.receiverId === userId && !msg.read) {
        conversation.unreadCount++;
      }
    });

    // Convert to array and sort by last message timestamp
    const conversationsArray = Array.from(conversations.values())
      .sort((a, b) => new Date(b.lastMessage.timestamp) - new Date(a.lastMessage.timestamp));

    res.json({
      conversations: conversationsArray,
      total: conversationsArray.length
    });

  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark messages as read
router.put('/read', authenticateToken, [
  body('tripId').trim().notEmpty().withMessage('Trip ID is required'),
  body('senderId').isInt().withMessage('Sender ID must be a number')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { tripId, senderId } = req.body;
    const userId = req.user.userId;
    const senderIdInt = parseInt(senderId);

    // Mark messages as read
    let updatedCount = 0;
    messages.forEach(msg => {
      if (msg.tripId === tripId && 
          msg.senderId === senderIdInt && 
          msg.receiverId === userId && 
          !msg.read) {
        msg.read = true;
        msg.status = 'read';
        updatedCount++;
      }
    });

    res.json({
      message: 'Messages marked as read',
      updatedCount
    });

  } catch (error) {
    console.error('Mark messages as read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get unread message count
router.get('/unread-count', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const unreadCount = messages.filter(msg => 
      msg.receiverId === userId && !msg.read
    ).length;

    res.json({ unreadCount });

  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search messages
router.get('/search', authenticateToken, (req, res) => {
  try {
    const { query, tripId } = req.query;
    const userId = req.user.userId;

    if (!query || query.trim().length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters' });
    }

    let searchMessages = messages.filter(msg => 
      (msg.senderId === userId || msg.receiverId === userId) &&
      msg.content.toLowerCase().includes(query.toLowerCase())
    );

    // Filter by tripId if provided
    if (tripId) {
      searchMessages = searchMessages.filter(msg => msg.tripId === tripId);
    }

    // Sort by timestamp (newest first)
    searchMessages.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({
      messages: searchMessages,
      total: searchMessages.length,
      query
    });

  } catch (error) {
    console.error('Search messages error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete message
router.delete('/:messageId', authenticateToken, (req, res) => {
  try {
    const messageId = parseInt(req.params.messageId);
    const messageIndex = messages.findIndex(msg => msg.id === messageId);

    if (messageIndex === -1) {
      return res.status(404).json({ error: 'Message not found' });
    }

    const message = messages[messageIndex];

    // Check if user owns this message
    if (message.senderId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only delete your own messages' });
    }

    messages.splice(messageIndex, 1);

    res.json({ message: 'Message deleted successfully' });

  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
