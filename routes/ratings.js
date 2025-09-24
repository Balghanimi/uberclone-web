const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Mock database - in production, replace with MongoDB/PostgreSQL
let ratings = [];
let nextRatingId = 1;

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
const ratingValidation = [
  body('ratedUserId').isInt().withMessage('Rated user ID must be a number'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional().trim().isLength({ max: 500 }).withMessage('Comment must be less than 500 characters'),
  body('tripId').trim().notEmpty().withMessage('Trip ID is required'),
  body('userType').isIn(['passenger', 'driver']).withMessage('User type must be passenger or driver')
];

// Create rating
router.post('/', authenticateToken, ratingValidation, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { ratedUserId, rating, comment, tripId, userType } = req.body;
    const raterId = req.user.userId;

    // Check if user is trying to rate themselves
    if (raterId === ratedUserId) {
      return res.status(400).json({ error: 'Cannot rate yourself' });
    }

    // Check if user has already rated this user for this trip
    const existingRating = ratings.find(r => 
      r.raterId === raterId && 
      r.ratedUserId === ratedUserId && 
      r.tripId === tripId
    );

    if (existingRating) {
      return res.status(400).json({ error: 'You have already rated this user for this trip' });
    }

    const newRating = {
      id: nextRatingId++,
      raterId,
      ratedUserId: parseInt(ratedUserId),
      rating: parseInt(rating),
      comment: comment || '',
      tripId,
      userType, // passenger rating driver or driver rating passenger
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    ratings.push(newRating);

    res.status(201).json({
      message: 'Rating created successfully',
      rating: newRating
    });

  } catch (error) {
    console.error('Create rating error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get ratings for a specific user
router.get('/user/:userId', (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const { userType, limit = 50, offset = 0 } = req.query;

    let userRatings = ratings.filter(r => r.ratedUserId === userId);

    // Filter by user type if provided
    if (userType) {
      userRatings = userRatings.filter(r => r.userType === userType);
    }

    // Sort by creation date (newest first)
    userRatings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Apply pagination
    const paginatedRatings = userRatings.slice(
      parseInt(offset), 
      parseInt(offset) + parseInt(limit)
    );

    // Calculate average rating
    const averageRating = userRatings.length > 0 
      ? userRatings.reduce((sum, r) => sum + r.rating, 0) / userRatings.length 
      : 0;

    // Calculate rating distribution
    const ratingDistribution = {
      5: userRatings.filter(r => r.rating === 5).length,
      4: userRatings.filter(r => r.rating === 4).length,
      3: userRatings.filter(r => r.rating === 3).length,
      2: userRatings.filter(r => r.rating === 2).length,
      1: userRatings.filter(r => r.rating === 1).length
    };

    res.json({
      ratings: paginatedRatings,
      total: userRatings.length,
      averageRating: Math.round(averageRating * 100) / 100,
      ratingDistribution
    });

  } catch (error) {
    console.error('Get user ratings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all ratings with filtering
router.get('/', (req, res) => {
  try {
    const { 
      userType, 
      minRating, 
      maxRating, 
      dateFrom, 
      dateTo, 
      limit = 50, 
      offset = 0 
    } = req.query;

    let filteredRatings = [...ratings];

    // Apply filters
    if (userType) {
      filteredRatings = filteredRatings.filter(r => r.userType === userType);
    }

    if (minRating) {
      filteredRatings = filteredRatings.filter(r => r.rating >= parseInt(minRating));
    }

    if (maxRating) {
      filteredRatings = filteredRatings.filter(r => r.rating <= parseInt(maxRating));
    }

    if (dateFrom) {
      filteredRatings = filteredRatings.filter(r => 
        new Date(r.createdAt) >= new Date(dateFrom)
      );
    }

    if (dateTo) {
      filteredRatings = filteredRatings.filter(r => 
        new Date(r.createdAt) <= new Date(dateTo)
      );
    }

    // Sort by creation date (newest first)
    filteredRatings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Apply pagination
    const paginatedRatings = filteredRatings.slice(
      parseInt(offset), 
      parseInt(offset) + parseInt(limit)
    );

    res.json({
      ratings: paginatedRatings,
      total: filteredRatings.length
    });

  } catch (error) {
    console.error('Get ratings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get rating by ID
router.get('/:id', (req, res) => {
  try {
    const ratingId = parseInt(req.params.id);
    const rating = ratings.find(r => r.id === ratingId);

    if (!rating) {
      return res.status(404).json({ error: 'Rating not found' });
    }

    res.json({ rating });

  } catch (error) {
    console.error('Get rating error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update rating
router.put('/:id', authenticateToken, ratingValidation, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const ratingId = parseInt(req.params.id);
    const ratingIndex = ratings.findIndex(r => r.id === ratingId);

    if (ratingIndex === -1) {
      return res.status(404).json({ error: 'Rating not found' });
    }

    const rating = ratings[ratingIndex];

    // Check if user owns this rating
    if (rating.raterId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only update your own ratings' });
    }

    const { rating: newRating, comment } = req.body;

    // Update rating
    ratings[ratingIndex] = {
      ...rating,
      rating: parseInt(newRating),
      comment: comment || rating.comment,
      updatedAt: new Date().toISOString()
    };

    res.json({
      message: 'Rating updated successfully',
      rating: ratings[ratingIndex]
    });

  } catch (error) {
    console.error('Update rating error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete rating
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const ratingId = parseInt(req.params.id);
    const ratingIndex = ratings.findIndex(r => r.id === ratingId);

    if (ratingIndex === -1) {
      return res.status(404).json({ error: 'Rating not found' });
    }

    const rating = ratings[ratingIndex];

    // Check if user owns this rating
    if (rating.raterId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only delete your own ratings' });
    }

    ratings.splice(ratingIndex, 1);

    res.json({ message: 'Rating deleted successfully' });

  } catch (error) {
    console.error('Delete rating error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get ratings given by user
router.get('/given/:userId', (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const { limit = 50, offset = 0 } = req.query;

    const givenRatings = ratings.filter(r => r.raterId === userId);

    // Sort by creation date (newest first)
    givenRatings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Apply pagination
    const paginatedRatings = givenRatings.slice(
      parseInt(offset), 
      parseInt(offset) + parseInt(limit)
    );

    res.json({
      ratings: paginatedRatings,
      total: givenRatings.length
    });

  } catch (error) {
    console.error('Get given ratings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get rating statistics
router.get('/stats/overview', (req, res) => {
  try {
    const { userType } = req.query;

    let filteredRatings = ratings;
    if (userType) {
      filteredRatings = ratings.filter(r => r.userType === userType);
    }

    const totalRatings = filteredRatings.length;
    const averageRating = totalRatings > 0 
      ? filteredRatings.reduce((sum, r) => sum + r.rating, 0) / totalRatings 
      : 0;

    const ratingDistribution = {
      5: filteredRatings.filter(r => r.rating === 5).length,
      4: filteredRatings.filter(r => r.rating === 4).length,
      3: filteredRatings.filter(r => r.rating === 3).length,
      2: filteredRatings.filter(r => r.rating === 2).length,
      1: filteredRatings.filter(r => r.rating === 1).length
    };

    // Get recent ratings (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentRatings = filteredRatings.filter(r => 
      new Date(r.createdAt) >= thirtyDaysAgo
    );

    res.json({
      totalRatings,
      averageRating: Math.round(averageRating * 100) / 100,
      ratingDistribution,
      recentRatings: recentRatings.length
    });

  } catch (error) {
    console.error('Get rating stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
