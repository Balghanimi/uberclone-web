const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Mock database - in production, replace with MongoDB/PostgreSQL
let demands = [];
let nextDemandId = 1;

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
const demandValidation = [
  body('pickupLocation').trim().notEmpty().withMessage('Pickup location is required'),
  body('dropLocation').trim().notEmpty().withMessage('Drop location is required'),
  body('date').isISO8601().withMessage('Invalid date format'),
  body('time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Invalid time format'),
  body('maxPrice').isNumeric().isFloat({ min: 0 }).withMessage('Max price must be a positive number'),
  body('passengers').isInt({ min: 1, max: 8 }).withMessage('Passengers must be between 1 and 8'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters')
];

// Create new demand
router.post('/', authenticateToken, demandValidation, (req, res) => {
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
      maxPrice,
      passengers,
      notes
    } = req.body;

    // Check if user is a passenger
    if (req.user.userType !== 'passenger') {
      return res.status(403).json({ error: 'Only passengers can create demands' });
    }

    const newDemand = {
      id: nextDemandId++,
      passengerId: req.user.userId,
      passengerName: req.user.name || 'Passenger',
      passengerPhone: req.user.phone,
      pickupLocation,
      dropLocation,
      date,
      time,
      maxPrice: parseFloat(maxPrice),
      passengers: parseInt(passengers),
      notes: notes || '',
      status: 'active', // active, completed, cancelled
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      offers: []
    };

    demands.push(newDemand);

    res.status(201).json({
      message: 'Demand created successfully',
      demand: newDemand
    });

  } catch (error) {
    console.error('Create demand error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all demands with optional filtering
router.get('/', (req, res) => {
  try {
    const { 
      pickupLocation, 
      dropLocation, 
      date, 
      maxPrice, 
      minPassengers,
      status = 'active' 
    } = req.query;

    let filteredDemands = demands.filter(demand => demand.status === status);

    // Apply filters
    if (pickupLocation) {
      filteredDemands = filteredDemands.filter(demand => 
        demand.pickupLocation.toLowerCase().includes(pickupLocation.toLowerCase())
      );
    }

    if (dropLocation) {
      filteredDemands = filteredDemands.filter(demand => 
        demand.dropLocation.toLowerCase().includes(dropLocation.toLowerCase())
      );
    }

    if (date) {
      filteredDemands = filteredDemands.filter(demand => 
        demand.date === date
      );
    }

    if (maxPrice) {
      filteredDemands = filteredDemands.filter(demand => 
        demand.maxPrice <= parseFloat(maxPrice)
      );
    }

    if (minPassengers) {
      filteredDemands = filteredDemands.filter(demand => 
        demand.passengers >= parseInt(minPassengers)
      );
    }

    // Sort by creation date (newest first)
    filteredDemands.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      demands: filteredDemands,
      total: filteredDemands.length
    });

  } catch (error) {
    console.error('Get demands error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get demand by ID
router.get('/:id', (req, res) => {
  try {
    const demandId = parseInt(req.params.id);
    const demand = demands.find(d => d.id === demandId);

    if (!demand) {
      return res.status(404).json({ error: 'Demand not found' });
    }

    res.json({ demand });

  } catch (error) {
    console.error('Get demand error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update demand
router.put('/:id', authenticateToken, demandValidation, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const demandId = parseInt(req.params.id);
    const demandIndex = demands.findIndex(d => d.id === demandId);

    if (demandIndex === -1) {
      return res.status(404).json({ error: 'Demand not found' });
    }

    // Check if user owns this demand
    if (demands[demandIndex].passengerId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only update your own demands' });
    }

    const {
      pickupLocation,
      dropLocation,
      date,
      time,
      maxPrice,
      passengers,
      notes,
      status
    } = req.body;

    // Update demand
    const updatedDemand = {
      ...demands[demandIndex],
      pickupLocation: pickupLocation || demands[demandIndex].pickupLocation,
      dropLocation: dropLocation || demands[demandIndex].dropLocation,
      date: date || demands[demandIndex].date,
      time: time || demands[demandIndex].time,
      maxPrice: maxPrice ? parseFloat(maxPrice) : demands[demandIndex].maxPrice,
      passengers: passengers ? parseInt(passengers) : demands[demandIndex].passengers,
      notes: notes || demands[demandIndex].notes,
      status: status || demands[demandIndex].status,
      updatedAt: new Date().toISOString()
    };

    demands[demandIndex] = updatedDemand;

    res.json({
      message: 'Demand updated successfully',
      demand: updatedDemand
    });

  } catch (error) {
    console.error('Update demand error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete demand
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const demandId = parseInt(req.params.id);
    const demandIndex = demands.findIndex(d => d.id === demandId);

    if (demandIndex === -1) {
      return res.status(404).json({ error: 'Demand not found' });
    }

    // Check if user owns this demand
    if (demands[demandIndex].passengerId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only delete your own demands' });
    }

    // Check if demand has active offers
    if (demands[demandIndex].offers && demands[demandIndex].offers.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete demand with active offers' 
      });
    }

    demands.splice(demandIndex, 1);

    res.json({ message: 'Demand deleted successfully' });

  } catch (error) {
    console.error('Delete demand error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get demands by passenger
router.get('/passenger/:passengerId', (req, res) => {
  try {
    const passengerId = parseInt(req.params.passengerId);
    const passengerDemands = demands.filter(d => d.passengerId === passengerId);

    res.json({
      demands: passengerDemands,
      total: passengerDemands.length
    });

  } catch (error) {
    console.error('Get passenger demands error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's own demands
router.get('/my/demands', authenticateToken, (req, res) => {
  try {
    const userDemands = demands.filter(d => d.passengerId === req.user.userId);

    res.json({
      demands: userDemands,
      total: userDemands.length
    });

  } catch (error) {
    console.error('Get my demands error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
