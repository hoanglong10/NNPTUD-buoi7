var express = require('express');
var router = express.Router();
let { checkLogin } = require('../utils/authHandler.js');
let reservationController = require('../controllers/reservations');

// GET all reservations của user
router.get('/', checkLogin, async function (req, res, next) {
    try {
        let userId = req.userId;
        let reservations = await reservationController.GetAllReservationsByUser(userId);
        res.send(reservations);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// GET 1 reservation của user
router.get('/:id', checkLogin, async function (req, res, next) {
    try {
        let userId = req.userId;
        let reservationId = req.params.id;
        let reservation = await reservationController.GetReservationById(reservationId, userId);
        
        if (!reservation) {
            return res.status(404).send({ message: 'Reservation not found' });
        }
        
        res.send(reservation);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST reserve cart
router.post('/reserveACart', checkLogin, async function (req, res, next) {
    try {
        let userId = req.userId;
        let reservation = await reservationController.ReserveCart(userId);
        res.status(201).send(reservation);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST reserve items (body gồm list product và quantity)
router.post('/reserveItems', checkLogin, async function (req, res, next) {
    try {
        let userId = req.userId;
        let { items } = req.body;
        
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).send({ message: 'Items array is required and cannot be empty' });
        }
        
        // Validate items structure
        for (let item of items) {
            if (!item.product || !item.quantity || item.quantity <= 0) {
                return res.status(400).send({ 
                    message: 'Each item must have valid product ID and quantity > 0' 
                });
            }
        }
        
        let reservation = await reservationController.ReserveItems(userId, items);
        res.status(201).send(reservation);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST cancel reservation
router.post('/cancelReserve/:id', checkLogin, async function (req, res, next) {
    try {
        let userId = req.userId;
        let reservationId = req.params.id;
        let reservation = await reservationController.CancelReservation(reservationId, userId);
        res.send(reservation);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

module.exports = router;
