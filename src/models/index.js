
const User = require('./user.model');
const Surprise = require('./surprise.model');
const Payment = require('./payment.model');
const LegalConsent = require('./legal-consent.model');
const LegalDocument = require('./legal-document.model');

// USER - SURPRISE
User.hasMany(Surprise, {
    foreignKey: 'userId',
    as: 'surprises',
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE'
});

Surprise.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user'
});

// SURPRISE - PAYMENT
Surprise.hasMany(Payment, {
    foreignKey: 'surpriseId',
    as: 'payments',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});

Payment.belongsTo(Surprise, {
    foreignKey: 'surpriseId',
    as: 'surprise',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});

// SURPRISE - LEGAL CONSENT
Surprise.hasOne(LegalConsent, {
    foreignKey: 'surpriseId',
    as: 'legalConsent',
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
});

LegalConsent.belongsTo(Surprise, {
    foreignKey: 'surpriseId',
    as: 'surprise'
});

// LEGAL DOCUMENT - LEGAL CONSENT

LegalDocument.hasMany(LegalConsent, {
    foreignKey: 'termsDocumentId',
    as: 'termsConsents'
});

LegalConsent.belongsTo(LegalDocument, {
    foreignKey: 'termsDocumentId',
    as: 'termsDocument'
});

LegalDocument.hasMany(LegalConsent, {
    foreignKey: 'privacyDocumentId',
    as: 'privacyConsents'
});

LegalConsent.belongsTo(LegalDocument, {
    foreignKey: 'privacyDocumentId',
    as: 'privacyDocument'
});

LegalDocument.hasMany(LegalConsent, {
    foreignKey: 'refundDocumentId',
    as: 'refundConsents'
});

LegalConsent.belongsTo(LegalDocument, {
    foreignKey: 'refundDocumentId',
    as: 'refundDocument'
});

LegalDocument.hasMany(LegalConsent, {
    foreignKey: 'deliveryDocumentId',
    as: 'deliveryConsents'
});

LegalConsent.belongsTo(LegalDocument, {
    foreignKey: 'deliveryDocumentId',
    as: 'deliveryDocument'
});

module.exports = {
    User,
    Surprise,
    Payment,
    LegalConsent,
    LegalDocument
};
