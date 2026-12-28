const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const sequelize = require('../config/database');
const { LegalDocument } = require('../models');

async function seedLegalDocuments() {
    try {
        const contentPath = path.join(
            __dirname,
            '../legal-documents/delivery-v1.0.md'
        );

        const content = fs.readFileSync(contentPath, 'utf8');

        const contentHash = crypto.createHash('sha256').update(content, 'utf8').digest('hex');

        const [document, created] = await LegalDocument.findOrCreate({
            where: {
                type: 'DELIVERY',
                version: '1.0'
            },
            defaults: {
                type: 'DELIVERY',
                version: '1.0',
                content,
                contentFormat: 'MARKDOWN',
                contentHash,
                status: 'ACTIVE',
                publishedAt: new Date('2026-12-28T00:00:00.000Z')
            }
        });

        console.log(created ? 'DELIVERY 1.0 creado correctamente' : 'DELIVERY 1.0 ya existe');
        console.log('Documento ID:', document.id);

    } catch (error) {
        console.error(error);
        throw error;
    } finally {
        await sequelize.close();
    }
}

seedLegalDocuments();