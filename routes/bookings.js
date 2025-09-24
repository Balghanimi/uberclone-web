const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Mock database - in production, replace with MongoDB/PostgreSQL
let bookings = [];
let bookingRequests = [];
let nextBookingId = 1;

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
const bookingValidation = [
  body('tripId').trim().notEmpty().withMessage('Trip ID is required'),
  body('tripType').isIn(['offer', 'demand']).withMessage('Trip type must be offer or demand'),
  body('tripInfo').isObject().withMessage('Trip info is required'),
  body('passengerInfo').isObject().withMessage('Passenger info is required')
];

// Create booking request
router.post('/', authenticateToken, bookingValidation, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { tripId, tripType, tripInfo, passengerInfo } = req.body;
    const passengerId = req.user.userId;

    // Check if user is a passenger
    if (req.user.userType !== 'passenger') {
      return res.status(403).json({ error: 'Only passengers can create bookings' });
    }

    // Determine driver ID based on trip type
    let driverId;
    if (tripType === 'offer') {
      // For offers, driverId would be the offer creator
      driverId = `driver_${tripId}`; // In real app, fetch from offers table
    } else {
      // For demands, driverId would be the current user (if they're a driver)
      driverId = req.user.userId;
    }

    const newBooking = {
      id: nextBookingId++,
      passengerId,
      driverId,
      tripId,
      tripType,
      tripInfo,
      passengerInfo,
      status: 'pending', // pending, accepted, rejected, cancelled, completed
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
      paymentStatus: 'pending', // pending, paid, refunded
      rating: null
    };

    bookingRequests.push(newBooking);

    res.status(201).json({
      message: 'Booking request created successfully',
      booking: newBooking
    });

  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all bookings for a user
router.get('/', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const userType = req.user.userType;
    const { status } = req.query;

    let userBookings = [];

    // Get confirmed bookings
    bookings.forEach(booking => {
      if ((userType === 'passenger' && booking.passengerId === userId) ||
          (userType === 'driver' && booking.driverId === userId)) {
        userBookings.push(booking);
      }
    });

    // Get pending requests
    bookingRequests.forEach(request => {
      if ((userType === 'passenger' && request.passengerId === userId) ||
          (userType === 'driver' && request.driverId === userId)) {
        userBookings.push(request);
      }
    });

    // Filter by status if provided
    if (status) {
      userBookings = userBookings.filter(booking => booking.status === status);
    }

    // Sort by creation date (newest first)
    userBookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      bookings: userBookings,
      total: userBookings.length
    });

  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get booking by ID
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id);
    const userId = req.user.userId;
    const userType = req.user.userType;

    // Search in confirmed bookings
    let booking = bookings.find(b => b.id === bookingId);
    
    // Search in pending requests if not found
    if (!booking) {
      booking = bookingRequests.find(b => b.id === bookingId);
    }

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Check if user has access to this booking
    if ((userType === 'passenger' && booking.passengerId !== userId) ||
        (userType === 'driver' && booking.driverId !== userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ booking });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Accept booking (driver only)
router.put('/:id/accept', authenticateToken, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id);
    const userId = req.user.userId;

    // Check if user is a driver
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ error: 'Only drivers can accept bookings' });
    }

    const requestIndex = bookingRequests.findIndex(b => b.id === bookingId);
    
    if (requestIndex === -1) {
      return res.status(404).json({ error: 'Booking request not found' });
    }

    const bookingRequest = bookingRequests[requestIndex];

    // Check if user is the driver for this booking
    if (bookingRequest.driverId !== userId) {
      return res.status(403).json({ error: 'You can only accept bookings for your trips' });
    }

    // Check if booking is still pending
    if (bookingRequest.status !== 'pending') {
      return res.status(400).json({ error: 'Booking request is no longer pending' });
    }

    // Move from requests to confirmed bookings
    const confirmedBooking = {
      ...bookingRequest,
      status: 'accepted',
      updatedAt: new Date().toISOString()
    };

    bookings.push(confirmedBooking);
    bookingRequests.splice(requestIndex, 1);

    res.json({
      message: 'Booking accepted successfully',
      booking: confirmedBooking
    });

  } catch (error) {
    console.error('Accept booking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reject booking (driver only)
router.put('/:id/reject', authenticateToken, [
  body('reason').optional().trim().isLength({ max: 500 }).withMessage('Reason must be less than 500 characters')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const bookingId = parseInt(req.params.id);
    const userId = req.user.userId;
    const { reason } = req.body;

    // Check if user is a driver
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ error: 'Only drivers can reject bookings' });
    }

    const requestIndex = bookingRequests.findIndex(b => b.id === bookingId);
    
    if (requestIndex === -1) {
      return res.status(404).json({ error: 'Booking request not found' });
    }

    const bookingRequest = bookingRequests[requestIndex];

    // Check if user is the driver for this booking
    if (bookingRequest.driverId !== userId) {
      return res.status(403).json({ error: 'You can only reject bookings for your trips' });
    }

    // Check if booking is still pending
    if (bookingRequest.status !== 'pending') {
      return res.status(400).json({ error: 'Booking request is no longer pending' });
    }

    // Update booking status
    bookingRequests[requestIndex] = {
      ...bookingRequest,
      status: 'rejected',
      rejectionReason: reason || '',
      updatedAt: new Date().toISOString()
    };

    res.json({
      message: 'Booking rejected successfully',
      booking: bookingRequests[requestIndex]
    });

  } catch (error) {
    console.error('Reject booking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Cancel booking
router.put('/:id/cancel', authenticateToken, [
  body('reason').optional().trim().isLength({ max: 500 }).withMessage('Reason must be less than 500 characters')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const bookingId = parseInt(req.params.id);
    const userId = req.user.userId;
    const { reason } = req.body;

    // Search in confirmed bookings
    let bookingIndex = bookings.findIndex(b => b.id === bookingId);
    let isConfirmedBooking = true;

    // Search in pending requests if not found
    if (bookingIndex === -1) {
      bookingIndex = bookingRequests.findIndex(b => b.id === bookingId);
      isConfirmedBooking = false;
    }

    if (bookingIndex === -1) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const booking = isConfirmedBooking ? bookings[bookingIndex] : bookingRequests[bookingIndex];

    // Check if user has permission to cancel
    if (booking.passengerId !== userId && booking.driverId !== userId) {
      return res.status(403).json({ error: 'You can only cancel your own bookings' });
    }

    // Check if booking can be cancelled
    if (booking.status === 'completed' || booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking cannot be cancelled' });
    }

    // Update booking status
    const cancelledBooking = {
      ...booking,
      status: 'cancelled',
      cancellationReason: reason || '',
      cancelledBy: booking.passengerId === userId ? 'passenger' : 'driver',
      updatedAt: new Date().toISOString()
    };

    if (isConfirmedBooking) {
      bookings[bookingIndex] = cancelledBooking;
    } else {
      bookingRequests[bookingIndex] = cancelledBooking;
    }

    res.json({
      message: 'Booking cancelled successfully',
      booking: cancelledBooking
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Complete booking
router.put('/:id/complete', authenticateToken, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id);
    const userId = req.user.userId;

    // Check if user is a driver
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ error: 'Only drivers can complete bookings' });
    }

    const bookingIndex = bookings.findIndex(b => b.id === bookingId);
    
    if (bookingIndex === -1) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const booking = bookings[bookingIndex];

    // Check if user is the driver for this booking
    if (booking.driverId !== userId) {
      return res.status(403).json({ error: 'You can only complete your own bookings' });
    }

    // Check if booking can be completed
    if (booking.status !== 'accepted') {
      return res.status(400).json({ error: 'Only accepted bookings can be completed' });
    }

    // Update booking status
    bookings[bookingIndex] = {
      ...booking,
      status: 'completed',
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    res.json({
      message: 'Booking completed successfully',
      booking: bookings[bookingIndex]
    });

  } catch (error) {
    console.error('Complete booking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get pending requests for driver
router.get('/driver/pending', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;

    // Check if user is a driver
    if (req.user.userType !== 'driver') {
      return res.status(403).json({ error: 'Only drivers can view pending requests' });
    }

    const pendingRequests = bookingRequests.filter(request => 
      request.driverId === userId && request.status === 'pending'
    );

    // Sort by creation date (newest first)
    pendingRequests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      requests: pendingRequests,
      total: pendingRequests.length
    });

  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get booking statistics
router.get('/stats/summary', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const userType = req.user.userType;

    let userBookings = [];

    // Get confirmed bookings
    bookings.forEach(booking => {
      if ((userType === 'passenger' && booking.passengerId === userId) ||
          (userType === 'driver' && booking.driverId === userId)) {
        userBookings.push(booking);
      }
    });

    // Get pending requests
    bookingRequests.forEach(request => {
      if ((userType === 'passenger' && request.passengerId === userId) ||
          (userType === 'driver' && request.driverId === userId)) {
        userBookings.push(request);
      }
    });

    const stats = {
      total: userBookings.length,
      pending: 0,
      accepted: 0,
      completed: 0,
      cancelled: 0,
      rejected: 0
    };

    userBookings.forEach(booking => {
      stats[booking.status] = (stats[booking.status] || 0) + 1;
    });

    res.json({ stats });

  } catch (error) {
    console.error('Get booking stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
