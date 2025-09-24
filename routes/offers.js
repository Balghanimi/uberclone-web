const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Mock database - in production, replace with MongoDB/PostgreSQL
let offers = [];
let nextOfferId = 1;

// Middleware to verify JWT token (import from auth.js in production)
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  // In production, verify JWT token here
  // For now, we'll extract user info from token
  try {
    const decoded = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ error: 'Invalid token' });
  }
};

// Validation rules
const offerValidation = [
  body('pickupLocation').trim().notEmpty().withMessage('Pickup location is required'),
  body('dropLocation').trim().notEmpty().withMessage('Drop location is required'),
  body('date').isISO8601().withMessage('Invalid date format'),
  body('time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid time format'),
  body('price').isNumeric().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('seats').isInt({ min: 1, max: 8 }).withMessage('Seats must be between 1 and 8'),
  body('carModel').optional().trim().isLength({ min: 2 }).withMessage('Car model must be at least 2 characters'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters')
];

// Create new offer
router.post('/', authenticateToken, offerValidation, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const {
      pickupLocation,
      dropLocation,
      date,
      time,
      price,
      seats,
      carModel,
      notes
    } = req.body;

    // Check if user is a driver
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ error: 'Only drivers can create offers' });
    }

    const newOffer = {
      id: nextOfferId++,
      driverId: req.user.userId,
      driverName: req.user.name || 'Driver',
      driverPhone: req.user.phone,
      pickupLocation,
      dropLocation,
      date,
      time,
      price: parseFloat(price),
      seats: parseInt(seats),
      availableSeats: parseInt(seats),
      carModel: carModel || 'سيارة',
      notes: notes || '',
      status: 'active', // active, completed, cancelled
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      bookings: []
    };

    offers.push(newOffer);

    res.status(201).json({
      message: 'Offer created successfully',
      offer: newOffer
    });

  } catch (error) {
    console.error('Create offer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all offers with optional filtering
router.get('/', (req, res) => {
  try {
    const { 
      pickupLocation, 
      dropLocation, 
      date, 
      maxPrice, 
      minSeats,
      status = 'active' 
    } = req.query;

    let filteredOffers = offers.filter(offer => offer.status === status);

    // Apply filters
    if (pickupLocation) {
      filteredOffers = filteredOffers.filter(offer => 
        offer.pickupLocation.toLowerCase().includes(pickupLocation.toLowerCase())
      );
    }

    if (dropLocation) {
      filteredOffers = filteredOffers.filter(offer => 
        offer.dropLocation.toLowerCase().includes(dropLocation.toLowerCase())
      );
    }

    if (date) {
      filteredOffers = filteredOffers.filter(offer => 
        offer.date === date
      );
    }

    if (maxPrice) {
      filteredOffers = filteredOffers.filter(offer => 
        offer.price <= parseFloat(maxPrice)
      );
    }

    if (minSeats) {
      filteredOffers = filteredOffers.filter(offer => 
        offer.availableSeats >= parseInt(minSeats)
      );
    }

    // Sort by creation date (newest first)
    filteredOffers.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      offers: filteredOffers,
      total: filteredOffers.length
    });

  } catch (error) {
    console.error('Get offers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get offer by ID
router.get('/:id', (req, res) => {
  try {
    const offerId = parseInt(req.params.id);
    const offer = offers.find(o => o.id === offerId);

    if (!offer) {
      return res.status(404).json({ error: 'Offer not found' });
    }

    res.json({ offer });

  } catch (error) {
    console.error('Get offer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update offer
router.put('/:id', authenticateToken, offerValidation, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const offerId = parseInt(req.params.id);
    const offerIndex = offers.findIndex(o => o.id === offerId);

    if (offerIndex === -1) {
      return res.status(404).json({ error: 'Offer not found' });
    }

    // Check if user owns this offer
    if (offers[offerIndex].driverId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only update your own offers' });
    }

    const {
      pickupLocation,
      dropLocation,
      date,
      time,
      price,
      seats,
      carModel,
      notes,
      status
    } = req.body;

    // Update offer
    const updatedOffer = {
      ...offers[offerIndex],
      pickupLocation: pickupLocation || offers[offerIndex].pickupLocation,
      dropLocation: dropLocation || offers[offerIndex].dropLocation,
      date: date || offers[offerIndex].date,
      time: time || offers[offerIndex].time,
      price: price ? parseFloat(price) : offers[offerIndex].price,
      seats: seats ? parseInt(seats) : offers[offerIndex].seats,
      carModel: carModel || offers[offerIndex].carModel,
      notes: notes || offers[offerIndex].notes,
      status: status || offers[offerIndex].status,
      updatedAt: new Date().toISOString()
    };

    offers[offerIndex] = updatedOffer;

    res.json({
      message: 'Offer updated successfully',
      offer: updatedOffer
    });

  } catch (error) {
    console.error('Update offer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete offer
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const offerId = parseInt(req.params.id);
    const offerIndex = offers.findIndex(o => o.id === offerId);

    if (offerIndex === -1) {
      return res.status(404).json({ error: 'Offer not found' });
    }

    // Check if user owns this offer
    if (offers[offerIndex].driverId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only delete your own offers' });
    }

    // Check if offer has active bookings
    if (offers[offerIndex].bookings && offers[offerIndex].bookings.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete offer with active bookings' 
      });
    }

    offers.splice(offerIndex, 1);

    res.json({ message: 'Offer deleted successfully' });

  } catch (error) {
    console.error('Delete offer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get offers by driver
router.get('/driver/:driverId', (req, res) => {
  try {
    const driverId = parseInt(req.params.driverId);
    const driverOffers = offers.filter(o => o.driverId === driverId);

    res.json({
      offers: driverOffers,
      total: driverOffers.length
    });

  } catch (error) {
    console.error('Get driver offers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's own offers
router.get('/my/offers', authenticateToken, (req, res) => {
  try {
    const userOffers = offers.filter(o => o.driverId === req.user.userId);

    res.json({
      offers: userOffers,
      total: userOffers.length
    });

  } catch (error) {
    console.error('Get my offers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
