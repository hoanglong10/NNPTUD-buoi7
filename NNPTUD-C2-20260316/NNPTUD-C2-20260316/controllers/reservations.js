let reservationModel = require('../schemas/reservations');
let cartModel = require('../schemas/cart');
let productModel = require('../schemas/products');
let inventoryModel = require('../schemas/inventories');
const { default: mongoose } = require('mongoose');

module.exports = {
    GetAllReservationsByUser: async function (userId) {
        return await reservationModel.find({
            user: userId
        }).populate('items.product');
    },

    GetReservationById: async function (reservationId, userId) {
        return await reservationModel.findOne({
            _id: reservationId,
            user: userId
        }).populate('items.product');
    },

    ReserveCart: async function (userId) {
        // Kiểm tra môi trường - nếu không phải replica set thì không dùng transaction
        const useTransaction = process.env.NODE_ENV === 'production';
        
        if (useTransaction) {
            return await this.ReserveCartWithTransaction(userId);
        } else {
            return await this.ReserveCartWithoutTransaction(userId);
        }
    },

    ReserveCartWithoutTransaction: async function (userId) {
        try {
            // Lấy cart của user
            let cart = await cartModel.findOne({ user: userId }).populate('items.product');
            if (!cart || cart.items.length === 0) {
                throw new Error('Cart is empty');
            }

            // Kiểm tra và tính toán
            let reservationItems = [];
            let totalAmount = 0;

            for (let item of cart.items) {
                let product = item.product;
                let inventory = await inventoryModel.findOne({ product: product._id });
                
                if (!inventory || inventory.quantity < item.quantity) {
                    throw new Error(`Not enough stock for product: ${product.title}`);
                }

                // Trừ inventory
                inventory.quantity -= item.quantity;
                inventory.reserved += item.quantity;
                await inventory.save();

                let subtotal = product.price * item.quantity;
                reservationItems.push({
                    product: product._id,
                    quantity: item.quantity,
                    price: product.price,
                    subtotal: subtotal
                });
                totalAmount += subtotal;
            }

            // Tạo reservation
            let expiredAt = new Date();
            expiredAt.setMinutes(expiredAt.getMinutes() + 15); // 15 phút

            let newReservation = new reservationModel({
                user: userId,
                items: reservationItems,
                totalAmount: totalAmount,
                status: 'actived',
                ExpiredAt: expiredAt
            });
            await newReservation.save();

            // Xóa cart
            cart.items = [];
            await cart.save();

            return await reservationModel.findById(newReservation._id).populate('items.product');
        } catch (error) {
            throw error;
        }
    },

    ReserveCartWithTransaction: async function (userId) {
        let session = await mongoose.startSession();
        session.startTransaction();
        try {
            // Lấy cart của user
            let cart = await cartModel.findOne({ user: userId }).populate('items.product').session(session);
            if (!cart || cart.items.length === 0) {
                throw new Error('Cart is empty');
            }

            // Kiểm tra và tính toán
            let reservationItems = [];
            let totalAmount = 0;

            for (let item of cart.items) {
                let product = item.product;
                let inventory = await inventoryModel.findOne({ product: product._id }).session(session);
                
                if (!inventory || inventory.quantity < item.quantity) {
                    throw new Error(`Not enough stock for product: ${product.title}`);
                }

                // Trừ inventory
                inventory.quantity -= item.quantity;
                inventory.reserved += item.quantity;
                await inventory.save({ session });

                let subtotal = product.price * item.quantity;
                reservationItems.push({
                    product: product._id,
                    quantity: item.quantity,
                    price: product.price,
                    subtotal: subtotal
                });
                totalAmount += subtotal;
            }

            // Tạo reservation
            let expiredAt = new Date();
            expiredAt.setMinutes(expiredAt.getMinutes() + 15); // 15 phút

            let newReservation = new reservationModel({
                user: userId,
                items: reservationItems,
                totalAmount: totalAmount,
                status: 'actived',
                ExpiredAt: expiredAt
            });
            await newReservation.save({ session });

            // Xóa cart
            cart.items = [];
            await cart.save({ session });

            await session.commitTransaction();
            session.endSession();

            return await reservationModel.findById(newReservation._id).populate('items.product');
        } catch (error) {
            await session.abortTransaction();
            session.endSession();
            throw error;
        }
    },

    ReserveItems: async function (userId, items) {
        const useTransaction = process.env.NODE_ENV === 'production';
        
        if (useTransaction) {
            return await this.ReserveItemsWithTransaction(userId, items);
        } else {
            return await this.ReserveItemsWithoutTransaction(userId, items);
        }
    },

    ReserveItemsWithoutTransaction: async function (userId, items) {
        try {
            let reservationItems = [];
            let totalAmount = 0;

            for (let item of items) {
                let product = await productModel.findById(item.product);
                if (!product) {
                    throw new Error(`Product not found: ${item.product}`);
                }

                let inventory = await inventoryModel.findOne({ product: product._id });
                
                if (!inventory || inventory.quantity < item.quantity) {
                    throw new Error(`Not enough stock for product: ${product.title}`);
                }

                // Trừ inventory
                inventory.quantity -= item.quantity;
                inventory.reserved += item.quantity;
                await inventory.save();

                let subtotal = product.price * item.quantity;
                reservationItems.push({
                    product: product._id,
                    quantity: item.quantity,
                    price: product.price,
                    subtotal: subtotal
                });
                totalAmount += subtotal;
            }

            // Tạo reservation
            let expiredAt = new Date();
            expiredAt.setMinutes(expiredAt.getMinutes() + 15);

            let newReservation = new reservationModel({
                user: userId,
                items: reservationItems,
                totalAmount: totalAmount,
                status: 'actived',
                ExpiredAt: expiredAt
            });
            await newReservation.save();

            return await reservationModel.findById(newReservation._id).populate('items.product');
        } catch (error) {
            throw error;
        }
    },

    ReserveItemsWithTransaction: async function (userId, items) {
        let session = await mongoose.startSession();
        session.startTransaction();
        try {
            let reservationItems = [];
            let totalAmount = 0;

            for (let item of items) {
                let product = await productModel.findById(item.product).session(session);
                if (!product) {
                    throw new Error(`Product not found: ${item.product}`);
                }

                let inventory = await inventoryModel.findOne({ product: product._id }).session(session);
                
                if (!inventory || inventory.quantity < item.quantity) {
                    throw new Error(`Not enough stock for product: ${product.title}`);
                }

                // Trừ inventory
                inventory.quantity -= item.quantity;
                inventory.reserved += item.quantity;
                await inventory.save({ session });

                let subtotal = product.price * item.quantity;
                reservationItems.push({
                    product: product._id,
                    quantity: item.quantity,
                    price: product.price,
                    subtotal: subtotal
                });
                totalAmount += subtotal;
            }

            // Tạo reservation
            let expiredAt = new Date();
            expiredAt.setMinutes(expiredAt.getMinutes() + 15);

            let newReservation = new reservationModel({
                user: userId,
                items: reservationItems,
                totalAmount: totalAmount,
                status: 'actived',
                ExpiredAt: expiredAt
            });
            await newReservation.save({ session });

            await session.commitTransaction();
            session.endSession();

            return await reservationModel.findById(newReservation._id).populate('items.product');
        } catch (error) {
            await session.abortTransaction();
            session.endSession();
            throw error;
        }
    },

    CancelReservation: async function (reservationId, userId) {
        const useTransaction = process.env.NODE_ENV === 'production';
        
        if (useTransaction) {
            return await this.CancelReservationWithTransaction(reservationId, userId);
        } else {
            return await this.CancelReservationWithoutTransaction(reservationId, userId);
        }
    },

    CancelReservationWithoutTransaction: async function (reservationId, userId) {
        try {
            let reservation = await reservationModel.findOne({
                _id: reservationId,
                user: userId
            });

            if (!reservation) {
                throw new Error('Reservation not found');
            }

            if (reservation.status !== 'actived') {
                throw new Error('Cannot cancel this reservation');
            }

            // Hoàn trả inventory
            for (let item of reservation.items) {
                let inventory = await inventoryModel.findOne({ 
                    product: item.product 
                });
                
                if (inventory) {
                    inventory.quantity += item.quantity;
                    inventory.reserved -= item.quantity;
                    await inventory.save();
                }
            }

            // Cập nhật status
            reservation.status = 'cancelled';
            await reservation.save();

            return reservation;
        } catch (error) {
            throw error;
        }
    },

    CancelReservationWithTransaction: async function (reservationId, userId) {
        let session = await mongoose.startSession();
        session.startTransaction();
        try {
            let reservation = await reservationModel.findOne({
                _id: reservationId,
                user: userId
            }).session(session);

            if (!reservation) {
                throw new Error('Reservation not found');
            }

            if (reservation.status !== 'actived') {
                throw new Error('Cannot cancel this reservation');
            }

            // Hoàn trả inventory
            for (let item of reservation.items) {
                let inventory = await inventoryModel.findOne({ 
                    product: item.product 
                }).session(session);
                
                if (inventory) {
                    inventory.quantity += item.quantity;
                    inventory.reserved -= item.quantity;
                    await inventory.save({ session });
                }
            }

            // Cập nhật status
            reservation.status = 'cancelled';
            await reservation.save({ session });

            await session.commitTransaction();
            session.endSession();

            return reservation;
        } catch (error) {
            await session.abortTransaction();
            session.endSession();
            throw error;
        }
    }
};
