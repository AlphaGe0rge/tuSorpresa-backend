const crypto = require('crypto');

const R2Service = require('./r2.service');
const sharp = require('sharp');
const { User, LegalDocument, Surprise, LegalConsent, Payment } = require('../models');
const sequelize = require('../config/database');
const { Op } = require('sequelize');
class SurpriseService {

    static getPlanDetails(plan) {

        const plans = {
            '30-days': {
                priceCop: 19990,
                durationDays: 30
            },
            permanent: {
                priceCop: 48990,
                durationDays: null
            },
            'permanent-upgrade': {
                priceCop: 35000,
                durationDays: null
            }
        };

        const selectedPlan = plans[plan];

        if (!selectedPlan) {
            throw new Error('INVALID_SURPRISE_PLAN');
        }

        return selectedPlan;
    }

    static generateToken() {
        return crypto.randomBytes(32).toString('hex');
    }

    static hashEditToken(token) {
        return crypto.createHash('sha512').update(token).digest('hex');
    }
    
    static async create(data, userId = null, metadata = {}) {

        this.validateData(data);

        const legalConsents = this.validateLegalConsents(data);

        let normalizedUserId = userId || null;

        let isAdmin = false;
        let isAdminCreatingForSelf = false;
        let isAdminCreatingForClient = false;

        if (normalizedUserId) {
            const user = await User.findByPk(normalizedUserId, {
                attributes: ['id', 'email', 'roles', 'status']
            });

            if (!user || user.status !== 'ACTIVE') {
                throw new Error('USER_NOT_FOUND_OR_INACTIVE');
            }

            isAdmin = user.roles === 'ADMIN';

            if (isAdmin) {
                const adminEmail = user.email.trim().toLowerCase();
                const providedEmail = data.email.trim().toLowerCase();

                isAdminCreatingForSelf = adminEmail === providedEmail;
                isAdminCreatingForClient = !isAdminCreatingForSelf;

                if (isAdminCreatingForClient) {
                    normalizedUserId = null;
                }
            }
        }

        let planDetails = null;

        if (isAdminCreatingForClient) {
            if (!['30-days', 'permanent'].includes(data.plan)) {
                throw new Error('INVALID_SURPRISE_PLAN');
            }

            planDetails = this.getPlanDetails(data.plan);
        }

        const publicToken = this.generateToken();
        const editToken = this.generateToken();
        const editTokenHash = this.hashEditToken(editToken);

        const transaction = await sequelize.transaction();

        try {

            const legalDocuments = await LegalDocument.findAll({
                where: {
                    type: {
                        [Op.in]: ['TERMS', 'PRIVACY', 'REFUND', 'DELIVERY']
                    },
                    status: 'ACTIVE'
                },
                transaction
            });

            const documentTypes = [
                'TERMS',
                'PRIVACY',
                'REFUND',
                'DELIVERY'
            ];

            const documentsByType = {};

            for (const type of documentTypes) {
                const documents = legalDocuments.filter(
                    document => document.type === type
                );

                if (documents.length !== 1) {
                    throw new Error('LEGAL_DOCUMENT_CONFIGURATION_INVALID');
                }

                documentsByType[type] = documents[0];
            }

            const termsDocument = documentsByType.TERMS;
            const privacyDocument = documentsByType.PRIVACY;
            const refundDocument = documentsByType.REFUND;
            const deliveryDocument = documentsByType.DELIVERY;

            const surprise = await Surprise.create({
                userId: normalizedUserId,
                template: data.template,
                publicToken,
                editTokenHash,
                recipientName: data.recipientName,
                senderName: data.senderName || null,
                email: data.email,
                photos: [],
                dynamicData: data.dynamicData || {},
                title: data.title || null,
                message: data.message || null,

                expiresAt: null,

                status: isAdmin ? 'ACTIVE' : 'PENDING_PAYMENT'
            }, { transaction });

            await LegalConsent.create({
                surpriseId: surprise.id,
                userId: normalizedUserId,
                email: data.email.trim().toLowerCase(),

                termsAccepted: legalConsents.termsAccepted,
                privacyAuthorized: legalConsents.privacyAuthorized,
                contentRightsConfirmed: legalConsents.contentRightsConfirmed,

                termsVersion: termsDocument.version,
                privacyVersion: privacyDocument.version,
                refundVersion: refundDocument.version,
                deliveryVersion: deliveryDocument.version,

                termsDocumentId: termsDocument.id,
                privacyDocumentId: privacyDocument.id,
                refundDocumentId: refundDocument.id,
                deliveryDocumentId: deliveryDocument.id,

                ipAddress: metadata.ipAddress || null,
                userAgent: metadata.userAgent || null
            }, { transaction });

            if (isAdminCreatingForClient) {

                const expiresAt = planDetails.durationDays ? new Date(surprise.createdAt.getTime() + planDetails.durationDays * 24 * 60 * 60 * 1000): null;
                const gracePeriodEndsAt = expiresAt ? new Date(expiresAt.getTime() + 20 * 24 * 60 * 60 * 1000) : null;

                await surprise.update({expiresAt, gracePeriodEndsAt}, { transaction });

                await Payment.create({
                    surpriseId: surprise.id,
                    attemptNumber: 1,
                    provider: 'MANUAL_TRANSFER',
                    reference: `MANUAL-${crypto.randomUUID()}`,
                    amountInCents: planDetails.priceCop * 100,
                    currency: 'COP',
                    status: 'APPROVED',
                    paymentMethodType: 'BANK_TRANSFER',
                    statusMessage: 'Transferencia verificada por administrador',
                    paidAt: surprise.createdAt,
                    plan: data.plan,
                    durationDays: planDetails.durationDays
                }, { transaction });
            }

            await transaction.commit();

            return {
                id: surprise.id,
                publicToken,
                editToken,
                status: surprise.status,
                template: surprise.template,
                createdAt: surprise.createdAt,
                requiresPayment: !isAdmin
            };

        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    static async getByUserId(userId) {

        if (!userId) throw new Error('USER_REQUIRED');

        const surprises = await Surprise.findAll({
            where: { userId },
            order: [['createdAt', 'DESC']],
            attributes: {
                exclude: ['editTokenHash']
            }
        });

        await Promise.all(
            surprises.map(surprise => this.refreshLifecycle(surprise))
        );

        return surprises;
    }

    static async getMyById(surpriseId, userId) {

        if (!userId) throw new Error('USER_REQUIRED');
        if (!surpriseId) throw new Error('SURPRISE_NOT_FOUND');

        const surprise = await Surprise.findOne({
            where: {
                id: surpriseId,
                userId
            },
            attributes: {
                exclude: ['editTokenHash']
            }
        });

        if (!surprise) throw new Error('SURPRISE_NOT_FOUND');

        await this.ensureOwnerViewable(surprise);

        return surprise;
    }

    static async getByEditToken(editToken) {

        if (!editToken) {
            throw new Error('SURPRISE_NOT_FOUND');
        }

        const editTokenHash = this.hashEditToken(editToken);

        const surprise = await Surprise.findOne({
            where: { editTokenHash }
        });

        if (!surprise) {
            throw new Error('SURPRISE_NOT_FOUND');
        }

        await this.ensurePendingPayment(surprise);

        return this.serializeSurprise(surprise);
    }

    static async updateMyById(surpriseId, userId, data) {

        if (!userId) throw new Error('USER_REQUIRED');

        if (!surpriseId) throw new Error('SURPRISE_NOT_FOUND');
        
        const surprise = await Surprise.findOne({
            where: {
                id: surpriseId,
                userId
            }
        });

        if (!surprise) throw new Error('SURPRISE_NOT_FOUND');
        
        await this.ensureEditable(surprise);

        const validated = this.validateData(data);

        await surprise.update({
            template: validated.template,
            recipientName: validated.recipientName,
            email: validated.email,
            senderName: validated.senderName,
            title: validated.title,
            message: validated.message,
            dynamicData: validated.dynamicData
        });

        return this.serializeSurprise(surprise);
    }

    static async updateByEditToken(editToken, data) {

        if (!editToken) {
            throw new Error('SURPRISE_NOT_FOUND');
        }

        const editTokenHash = this.hashEditToken(editToken);

        const surprise = await Surprise.findOne({
            where: { editTokenHash }
        });

        if (!surprise) {
            throw new Error('SURPRISE_NOT_FOUND');
        }

        await this.ensurePendingPayment(surprise);

        const validated = this.validateData(data);

        await surprise.update({
            template: validated.template,
            recipientName: validated.recipientName,
            email: validated.email,
            senderName: validated.senderName,
            title: validated.title,
            message: validated.message,
            dynamicData: validated.dynamicData
        });

        return this.serializeSurprise(surprise);
    }

    static async getPublic(publicToken) {

        const surprise = await Surprise.findOne({
            where: {
                publicToken
            },
            attributes: [
                'id',
                'template',
                'recipientName',
                'senderName',
                'title',
                'message',
                'photos',
                'dynamicData',
                'createdAt',
                'updatedAt',
                'expiresAt',
                'status'
            ]
        });

        if (!surprise) throw new Error('SURPRISE_NOT_FOUND');

        if (surprise.status === 'PENDING_PAYMENT') {
            throw new Error('SURPRISE_NOT_FOUND');
        }

        await this.ensurePubliclyViewable(surprise);

        return surprise;
    }

    static async uploadPhotosByUser(surpriseId, userId, files) {

        if (!userId) throw new Error('USER_REQUIRED');

        const surprise = await this.findOwnedSurprise(surpriseId, userId);

        return this.uploadPhotosToSurprise(surprise, files);
    }

    static async replacePhotosByUser(surpriseId, userId, files, removedPhotoKeys = []) {

        if (!userId) throw new Error('USER_REQUIRED');

        const surprise = await this.findOwnedSurprise(surpriseId, userId);

        return this.replacePhotos(surprise, files, removedPhotoKeys);

    }

    static async replacePhotosByEditToken(editToken, files, removedPhotoKeys = []) {

        if (!editToken) throw new Error('SURPRISE_NOT_FOUND');

        const editTokenHash = this.hashEditToken(editToken);

        const surprise = await Surprise.findOne({
            where: { editTokenHash }
        });

        if (!surprise) throw new Error('SURPRISE_NOT_FOUND');

        await this.ensurePendingPayment(surprise);

        return this.replacePhotos(surprise, files, removedPhotoKeys);
    }

    static async deletePhotoByUser(surpriseId, userId, photoKey) {

        if (!userId) throw new Error('USER_REQUIRED');

        const surprise = await this.findOwnedSurprise(surpriseId, userId);

        return this.deletePhotoFromSurprise(surprise, photoKey);
    }

    static async uploadPhotos(editToken, files) {

        if (!editToken) throw new Error('SURPRISE_NOT_FOUND');
        
        const editTokenHash = this.hashEditToken(editToken);

        const surprise = await Surprise.findOne({
            where: {
                editTokenHash
            }
        });

        if (!surprise) throw new Error('SURPRISE_NOT_FOUND');

        await this.ensurePendingPayment(surprise);
        
        return this.uploadPhotosToSurprise(surprise, files);
    }

    static async replacePhotos(surprise, files, removedPhotoKeys = []) {

        if (!Array.isArray(files)) {
            throw new Error('PHOTOS_REQUIRED');
        }

        if (!Array.isArray(removedPhotoKeys)) {
            throw new Error('INVALID_REMOVED_PHOTO_KEYS');
        }

        if (removedPhotoKeys.some(key => typeof key !== 'string' || !key.trim())) {
            throw new Error('INVALID_REMOVED_PHOTO_KEYS');
        }

        const currentPhotos = Array.isArray(surprise.photos) ? surprise.photos : [];

        const uniqueRemovedKeys = [...new Set(removedPhotoKeys)];

        // Verificar que todas las fotografías solicitadas
        // realmente pertenezcan a esta sorpresa.
        const removedPhotos = currentPhotos.filter(photo => uniqueRemovedKeys.includes(photo.key));

        if (removedPhotos.length !== uniqueRemovedKeys.length) {
            throw new Error('PHOTO_NOT_FOUND');
        }

        const retainedPhotos = currentPhotos.filter(photo => !uniqueRemovedKeys.includes(photo.key));

        if (retainedPhotos.length + files.length > 3) {
            throw new Error('TOO_MANY_PHOTOS');
        }

        const uploadedPhotos = [];

        try {

            // 1. Validar y subir primero todas las fotografías nuevas.
            for (const file of files) {

                const extension = this.getExtension(file.originalname);

                if (!['jpg', 'jpeg', 'png', 'webp'].includes(extension)) {
                    throw new Error('INVALID_PHOTO_TYPE');
                }

                // Optimizar fotografía
                const optimizedPhoto = await this.optimizePhoto(file);

                const fileName = `${crypto.randomUUID()}.${optimizedPhoto.extension}`;

                const key = `surprises/${surprise.publicToken}/${fileName}`;

                const photo = await R2Service.upload(
                    key,
                    optimizedPhoto.buffer,
                    optimizedPhoto.mimetype
                );

                uploadedPhotos.push(photo);
            }

            // 2. Actualizar la base de datos conservando las fotografías
            // que no se eliminaron y agregando las nuevas.
            const updatedPhotos = [
                ...retainedPhotos,
                ...uploadedPhotos
            ];

            await surprise.update({
                photos: updatedPhotos
            });

            // 3. Solo después de guardar la nueva lista,
            // eliminar de R2 las fotografías reemplazadas.
            const deleteResults = await Promise.allSettled(
                removedPhotos.map(photo => R2Service.delete(photo.key))
            );

            deleteResults.forEach((result, index) => {
                if (result.status === 'rejected') {
                    console.error(
                        'Unable to delete replaced photo from R2:',
                        removedPhotos[index].key,
                        result.reason
                    );
                }
            });

            return {
                photos: updatedPhotos
            };

        } catch (error) {

            // Si falla la subida o la actualización de la base de datos,
            // intentar eliminar únicamente las fotografías nuevas.
            for (const photo of uploadedPhotos) {

                try {
                    await R2Service.delete(photo.key);
                } catch (deleteError) {
                    console.error(
                        'Unable to rollback new R2 photo:',
                        deleteError
                    );
                }
            }

            throw error;
        }
    }

    static async findOwnedSurprise(surpriseId, userId) {

        if (!surpriseId) throw new Error('SURPRISE_NOT_FOUND');
        
        const surprise = await Surprise.findOne({
            where: {
                id: surpriseId,
                userId
            }
        });

        if (!surprise) throw new Error('SURPRISE_NOT_FOUND');
        
        await this.ensureEditable(surprise);

        return surprise;
    }

    static async uploadPhotosToSurprise(surprise, files) {

        if (!Array.isArray(files) || !files.length) {
            throw new Error('PHOTOS_REQUIRED');
        }

        if (files.length > 3) throw new Error('TOO_MANY_PHOTOS');

        await this.ensureAvailable(surprise);

        const currentPhotos = Array.isArray(surprise.photos) ? surprise.photos : [];

        if (currentPhotos.length + files.length > 3) {
            throw new Error('TOO_MANY_PHOTOS');
        }

        const uploadedPhotos = [];

        try {

            for (const file of files) {

                const extension = this.getExtension(file.originalname);

                if (!['jpg', 'jpeg', 'png', 'webp'].includes(extension)) {
                    throw new Error('INVALID_PHOTO_TYPE');
                }

                const fileName = `${crypto.randomUUID()}.${extension}`;

                const key = `surprises/${surprise.publicToken}/${fileName}`;

                const photo = await R2Service.upload(
                    key,
                    file.buffer,
                    file.mimetype
                );

                uploadedPhotos.push(photo);
            }

            const photos = [...currentPhotos, ...uploadedPhotos];

            await surprise.update({photos});

            return {
                photos
            }

        } catch (error) {

            for (const photo of uploadedPhotos) {

                try {

                    await R2Service.delete(photo.key);

                } catch (deleteError) {
                    console.error('Unable to rollback R2 photo:', deleteError);
                }
            }

            throw error;
        }
    }

    static async deletePhotoFromSurprise(surprise, photoKey) {

        if (!photoKey) throw new Error('PHOTO_NOT_FOUND');
        
        await this.ensureAvailable(surprise);

        const currentPhotos = Array.isArray(surprise.photos) ? surprise.photos : [];

        const photo = currentPhotos.find(item => item.key === photoKey);

        if (!photo) throw new Error('PHOTO_NOT_FOUND');
        
        await R2Service.delete(photo.key);

        const photos = currentPhotos.filter(item => item.key !== photoKey);

        await surprise.update({photos});

        return {
            photos
        };
    }

    static async refreshLifecycle(surprise, transaction = null) {

        if (!surprise) {
            throw new Error('SURPRISE_NOT_FOUND');
        }

        const now = new Date();
        const updates = {};

        if (surprise.status === 'ACTIVE' && surprise.expiresAt) {
            const expiresAt = new Date(surprise.expiresAt);

            if (!surprise.gracePeriodEndsAt) {
                updates.gracePeriodEndsAt = new Date(
                    expiresAt.getTime() + 20 * 24 * 60 * 60 * 1000
                );
            }

            if (expiresAt <= now) {
                updates.status = 'EXPIRED';
            }
        }

        const gracePeriodEndsAt = updates.gracePeriodEndsAt || surprise.gracePeriodEndsAt;

        const currentStatus = updates.status || surprise.status;

        if (currentStatus === 'EXPIRED') {
            if (!gracePeriodEndsAt && surprise.expiresAt) {
                updates.gracePeriodEndsAt = new Date(
                    new Date(surprise.expiresAt).getTime() +
                    20 * 24 * 60 * 60 * 1000
                );
            }

            const deadline = updates.gracePeriodEndsAt || gracePeriodEndsAt;

            if (deadline && now > new Date(deadline)) {
                updates.status = 'DISABLED';
            }
        }

        if (Object.keys(updates).length) {
            await surprise.update(updates, { transaction });
        }

        return surprise;
    }

    static async ensurePubliclyViewable(surprise) {

        await this.refreshLifecycle(surprise);

        if (surprise.status === 'ACTIVE') {
            return true;
        }

        if (surprise.status === 'EXPIRED' && surprise.gracePeriodEndsAt && new Date() <= new Date(surprise.gracePeriodEndsAt)) {
            return true;
        }

        throw new Error('SURPRISE_EXPIRED');
    }

    static async ensureOwnerViewable(surprise) {

        await this.refreshLifecycle(surprise);

        // El propietario puede continuar una sorpresa sin pagar.
        if (surprise.status === 'PENDING_PAYMENT') {
            return true;
        }

        if (surprise.status === 'ACTIVE') {
            return true;
        }

        // Durante el periodo de gracia puede consultar la sorpresa.
        if (
            surprise.status === 'EXPIRED' &&
            surprise.gracePeriodEndsAt &&
            new Date() <= new Date(surprise.gracePeriodEndsAt)
        ) {
            return true;
        }

        throw new Error('SURPRISE_EXPIRED');
    }

    static async ensureEditable(surprise) {
        await this.refreshLifecycle(surprise);

        if (!['ACTIVE', 'PENDING_PAYMENT'].includes(surprise.status)) {
            throw new Error('SURPRISE_EXPIRED');
        }

        return true;
    }

    static async ensureAvailable(surprise) {

        if (surprise.status === 'DELETED') {
            throw new Error('SURPRISE_NOT_FOUND');
        }

        if (surprise.status === 'EXPIRED' || this.isExpired(surprise)) {

            if (surprise.status !== 'EXPIRED') {
                await surprise.update({status: 'EXPIRED'});
            }

            throw new Error('SURPRISE_EXPIRED');
        }
    }

    static async ensurePendingPayment(surprise) {
        await this.refreshLifecycle(surprise);

        if (surprise.status !== 'PENDING_PAYMENT') {
            throw new Error('SURPRISE_NOT_PENDING_PAYMENT');
        }

        return true;
    }

    static isExpired(surprise) {

        if (!surprise.expiresAt) return false;
        
        return (new Date(surprise.expiresAt) <= new Date());
    }

    static getExtension(filename) {
        return filename.split('.').pop()?.toLowerCase() ?? '';
    }

    static serializeSurprise(surprise) {

        return {
            id: surprise.id,
            template: surprise.template,
            recipientName: surprise.recipientName,
            senderName: surprise.senderName,
            email: surprise.email,
            title: surprise.title,
            message: surprise.message,
            photos: surprise.photos || [],
            dynamicData: surprise.dynamicData || {},
            publicToken: surprise.publicToken,
            status: surprise.status,
            createdAt: surprise.createdAt,
            updatedAt: surprise.updatedAt,
            expiresAt: surprise.expiresAt,
            gracePeriodEndsAt: surprise.gracePeriodEndsAt
        };
    }

    static validateLegalConsents(data) {
        const consents = data?.legalConsents;

        if (!consents || consents.termsAccepted !== true || consents.privacyAuthorized !== true || consents.contentRightsConfirmed !== true) {
            throw new Error('LEGAL_CONSENTS_REQUIRED');
        }

        return consents;
    }

    static validateData(data) {

        if (!data || typeof data !== 'object' || Array.isArray(data)) {
            throw new Error('INVALID_DATA');
        }

        if (typeof data.template !== 'string') {
            throw new Error('TEMPLATE_REQUIRED');
        }

        if (!data.template.trim()) {
            throw new Error('TEMPLATE_REQUIRED');
        }

        if (data.template.length > 100) {
            throw new Error('INVALID_TEMPLATE');
        }

        const AVAILABLE_TEMPLATES = [
            'love-01',
            'love-02',
            'birthday-01',
            'friendship-01',
            'invitation-01',
            'anniversary-01'
        ];

        if (!AVAILABLE_TEMPLATES.includes(data.template)) {
            throw new Error('INVALID_TEMPLATE');
        }

        if (typeof data.recipientName !== 'string') {
            throw new Error('INVALID_RECIPIENT_NAME');
        }

        if (!data.recipientName.trim()) {
            throw new Error('RECIPIENT_NAME_REQUIRED');
        }

        if (data.recipientName.length > 100) {
            throw new Error('INVALID_RECIPIENT_NAME');
        }

        if (typeof data.email !== 'string') {
            throw new Error('INVALID_EMAIL');
        }

        if (!data.email.trim()) {
            throw new Error('EMAIL_REQUIRED');
        }

        if (data.email.length > 255) {
            throw new Error('INVALID_EMAIL');
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(data.email.trim())) {
            throw new Error('INVALID_EMAIL');
        }

        if (data.senderName !== undefined && data.senderName !== null && typeof data.senderName !== 'string') {
            throw new Error('INVALID_SENDER_NAME');
        }

        if (typeof data.senderName === 'string' && data.senderName.length > 100) {
            throw new Error('INVALID_SENDER_NAME');
        }

        if (typeof data.message !== 'string') {
            throw new Error('INVALID_MESSAGE');
        }

        if (!data.message.trim()) {
            throw new Error('MESSAGE_REQUIRED');
        }

        if (data.message.length > 10000) {
            throw new Error('INVALID_MESSAGE');
        }

        if (data.photos !== undefined && data.photos !== null && !Array.isArray(data.photos)) {
            throw new Error('INVALID_PHOTOS');
        }

        if (Array.isArray(data.photos) && data.photos.length > 3) {
            throw new Error('TOO_MANY_PHOTOS');
        }

        if (data.dynamicData !== undefined && data.dynamicData !== null 
            && (typeof data.dynamicData !== 'object' || Array.isArray(data.dynamicData))) {
            throw new Error('INVALID_DYNAMIC_DATA');
        }

        return {
            template: data.template.trim(),
            recipientName: data.recipientName.trim(),
            senderName: typeof data.senderName === 'string' ? data.senderName.trim() || null : null,
            email: data.email.trim().toLowerCase(),
            title: typeof data.title === 'string' ? data.title.trim() || null : null,
            message: data.message.trim(),
            expiresAt: data.expiresAt || null,
            dynamicData: data.dynamicData || {}
        };
    }

    static async optimizePhoto(file) {

        const allowedTypes = [
            'image/jpg',
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            throw new Error('INVALID_PHOTO_TYPE');
        }

        try {

            const optimizedBuffer = await sharp(file.buffer)
                .rotate()
                .resize({
                    width: 1600,
                    height: 1600,
                    fit: 'inside',
                    withoutEnlargement: true
                })
                .webp({
                    quality: 82,
                    effort: 4
                })
                .toBuffer();

            return {
                buffer: optimizedBuffer,
                mimetype: 'image/webp',
                extension: 'webp'
            };

        } catch (error) {

            if (error.message === 'INVALID_PHOTO_TYPE') {
                throw error;
            }

            console.error('Unable to optimize photo:', error);

            throw new Error('PHOTO_PROCESSING_FAILED');
        }
    }
    
}

module.exports = SurpriseService;