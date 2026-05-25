/**
 * src/controllers/packageController.js
 * CRUD operations for travel packages.
 */
const { getDb } = require('../db/index');

// Helper: parse JSON fields from DB row
function parsePackage(row) {
    if (!row) return null;
    return {
        ...row,
        facilities: JSON.parse(row.facilities || '[]'),
    };
}

// ============================================================
// GET /api/packages
// Query params: dest, type, minPrice, maxPrice, subscription,
//               status, sort (price_asc|price_desc|newest|views), limit, offset
// ============================================================
function getPackages(req, res) {
    try {
        const db = getDb();
        const {
            dest = '',
            type = '',
            minPrice = 0,
            maxPrice = 99999,
            subscription = '',
            status = 'active',
            sort = 'views',
            limit = 50,
            offset = 0,
        } = req.query;

        const conditions = ['1=1'];
        const params = {};

        if (dest) {
            conditions.push(`(LOWER(destination) LIKE '%' || LOWER(@dest) || '%' OR LOWER(title) LIKE '%' || LOWER(@dest) || '%')`);
            params.dest = dest;
        }
        if (type) {
            conditions.push('type = @type');
            params.type = type;
        }
        if (subscription) {
            conditions.push('subscription = @subscription');
            params.subscription = subscription;
        }
        if (status) {
            conditions.push('status = @status');
            params.status = status;
        }

        conditions.push('price >= @minPrice AND price <= @maxPrice');
        params.minPrice = parseFloat(minPrice);
        params.maxPrice = parseFloat(maxPrice);

        const ORDER_MAP = {
            price_asc:  'price ASC',
            price_desc: 'price DESC',
            newest:     'created_at DESC',
            views:      'views DESC',
            nights:     'nights ASC',
        };
        const orderBy = ORDER_MAP[sort] || 'views DESC';

        params.limit  = parseInt(limit);
        params.offset = parseInt(offset);

        const sql = `
            SELECT * FROM packages
            WHERE ${conditions.join(' AND ')}
            ORDER BY ${orderBy}
            LIMIT @limit OFFSET @offset
        `;

        const rows = db.prepare(sql).all(params);
        const total = db.prepare(`SELECT COUNT(*) as c FROM packages WHERE ${conditions.join(' AND ')}`).get(params).c;

        res.json({
            data: rows.map(parsePackage),
            total,
            limit:  params.limit,
            offset: params.offset,
        });
    } catch (err) {
        console.error('[packages] getPackages error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// ============================================================
// GET /api/packages/:id
// ============================================================
function getPackageById(req, res) {
    try {
        const db = getDb();
        const row = db.prepare('SELECT * FROM packages WHERE id = ?').get(req.params.id);
        if (!row) return res.status(404).json({ error: 'Package not found' });

        // Increment view count
        db.prepare('UPDATE packages SET views = views + 1 WHERE id = ?').run(req.params.id);

        res.json(parsePackage(row));
    } catch (err) {
        console.error('[packages] getPackageById error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// ============================================================
// POST /api/packages
// Body: { title, destination, agency, type, price, nights,
//         subscription, facilities[], description, image }
// ============================================================
function createPackage(req, res) {
    try {
        const db = getDb();
        const {
            title, destination, agency = '', type, price, nights,
            subscription = 'Guest', facilities = [], description = '', image = '',
        } = req.body;

        if (!title || !destination || !type || !price || !nights) {
            return res.status(400).json({ error: 'Missing required fields: title, destination, type, price, nights' });
        }

        const result = db.prepare(`
            INSERT INTO packages (title, destination, agency, type, price, nights, subscription, facilities, description, image)
            VALUES (@title, @destination, @agency, @type, @price, @nights, @subscription, @facilities, @description, @image)
        `).run({
            title, destination, agency, type,
            price: parseFloat(price),
            nights: parseInt(nights),
            subscription,
            facilities: JSON.stringify(Array.isArray(facilities) ? facilities : []),
            description,
            image,
        });

        const created = db.prepare('SELECT * FROM packages WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(parsePackage(created));
    } catch (err) {
        console.error('[packages] createPackage error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// ============================================================
// PUT /api/packages/:id
// ============================================================
function updatePackage(req, res) {
    try {
        const db = getDb();
        const existing = db.prepare('SELECT * FROM packages WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Package not found' });

        const {
            title       = existing.title,
            destination = existing.destination,
            agency      = existing.agency,
            type        = existing.type,
            price       = existing.price,
            nights      = existing.nights,
            status      = existing.status,
            subscription = existing.subscription,
            facilities  = JSON.parse(existing.facilities),
            description = existing.description,
            image       = existing.image,
        } = req.body;

        db.prepare(`
            UPDATE packages
            SET title=@title, destination=@destination, agency=@agency, type=@type,
                price=@price, nights=@nights, status=@status, subscription=@subscription,
                facilities=@facilities, description=@description, image=@image,
                updated_at=datetime('now')
            WHERE id=@id
        `).run({
            id: req.params.id,
            title, destination, agency, type,
            price: parseFloat(price),
            nights: parseInt(nights),
            status, subscription,
            facilities: JSON.stringify(Array.isArray(facilities) ? facilities : []),
            description, image,
        });

        const updated = db.prepare('SELECT * FROM packages WHERE id = ?').get(req.params.id);
        res.json(parsePackage(updated));
    } catch (err) {
        console.error('[packages] updatePackage error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// ============================================================
// DELETE /api/packages/:id
// ============================================================
function deletePackage(req, res) {
    try {
        const db = getDb();
        const existing = db.prepare('SELECT id FROM packages WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Package not found' });

        db.prepare('DELETE FROM packages WHERE id = ?').run(req.params.id);
        res.json({ success: true, deletedId: parseInt(req.params.id) });
    } catch (err) {
        console.error('[packages] deletePackage error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

module.exports = { getPackages, getPackageById, createPackage, updatePackage, deletePackage };
