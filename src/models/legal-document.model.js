const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const LegalDocument = sequelize.define('LegalDocument', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    type: {
        type: DataTypes.ENUM('TERMS', 'PRIVACY', 'REFUND', 'DELIVERY'),
        allowNull: false
    },
    version: {
        type: DataTypes.STRING(20),
        allowNull: false
    },
    content: {
        type: DataTypes.TEXT('long'),
        allowNull: false
    },
    contentFormat: {
        type: DataTypes.ENUM('MARKDOWN', 'HTML', 'TEXT'),
        allowNull: false,
        defaultValue: 'MARKDOWN',
        field: 'content_format'
    },
    contentHash: {
        type: DataTypes.STRING(64),
        allowNull: false,
        field: 'content_hash'
    },
    status: {
        type: DataTypes.ENUM('DRAFT', 'ACTIVE', 'ARCHIVED'),
        allowNull: false,
        defaultValue: 'DRAFT'
    },
    publishedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'published_at'
    }
}, {
    tableName: 'legal_documents',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['type', 'version']
        }
    ]
});

module.exports = LegalDocument;