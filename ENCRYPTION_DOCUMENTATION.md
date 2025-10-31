# 🔐 Encryption Documentation

## Overview
Your Secure Medical File Management System uses **military-grade AES-256-CBC encryption** to protect all sensitive data.

---

## 🛡️ What is Encrypted?

### 1. **File Encryption** (Primary Feature)
**Location:** `server/utils/encryption.js`

#### How It Works:
```javascript
// When a file is uploaded:
1. User selects file → Sent to server
2. File buffer is encrypted using AES-256-CBC
3. Unique IV (Initialization Vector) generated for each file
4. Encrypted file saved to disk with random filename
5. Original filename + IV stored in database
6. File is UNREADABLE without decryption key
```

#### Technical Details:
- **Algorithm:** AES-256-CBC (Advanced Encryption Standard)
- **Key Size:** 256 bits (64 hex characters)
- **Block Size:** 128 bits
- **IV Length:** 16 bytes (unique per file)
- **Key Location:** Environment variable `ENCRYPTION_KEY`

#### Code Implementation:
```javascript
function encryptFile(buffer) {
  const iv = crypto.randomBytes(16);  // Random IV for each file
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  
  return {
    encryptedData: encrypted,  // Encrypted file content
    iv: iv.toString('hex')     // IV stored in database
  };
}
```

---

### 2. **Patient Data Encryption**
**Location:** `server/models/Patient.js`

#### Encrypted Fields:
✅ **Personal Information:**
- Social Security Number (SSN)
- Phone Number
- Email Address
- Street Address

✅ **Medical Records:**
- Allergies
- Chronic Conditions
- Current Medications
- Past Surgeries (procedure details)
- Family Medical History

✅ **Insurance Information:**
- Insurance Provider
- Policy Number
- Group Number

✅ **Emergency Contact:**
- Emergency Contact Name
- Emergency Contact Phone

✅ **Medical Notes:**
- Doctor's Notes
- Admission Reasons
- Treatment Notes

#### How It's Applied:
```javascript
// Text fields are encrypted using:
function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;  // Format: "iv:encryptedData"
}
```

---

### 3. **Password Encryption**
**Location:** `server/models/User.js`

#### How It Works:
- **Algorithm:** bcrypt (industry standard)
- **Salt Rounds:** 10
- **One-way hash:** Cannot be decrypted, only compared

```javascript
// Password is hashed before saving
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});
```

---

## 🔑 Encryption Keys

### Current Configuration (`.env` file):
```env
ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-minimum-32-characters
```

### ⚠️ **IMPORTANT: Production Security**
For production deployment:
1. Generate a NEW random 256-bit key:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. Store in secure environment variables
3. NEVER commit keys to git
4. Use different keys for dev/staging/production

---

## 🔄 Encryption Flow

### File Upload Process:
```
1. User selects file (e.g., medical_report.pdf)
   ↓
2. Frontend sends to: POST /api/files/upload
   ↓
3. Backend receives file buffer
   ↓
4. Generate random 16-byte IV
   ↓
5. Encrypt file buffer using AES-256-CBC
   ↓
6. Save encrypted file to disk as: "abc123_1234567890.pdf"
   ↓
7. Store in database:
   - originalName: "medical_report.pdf"
   - encryptedName: "abc123_1234567890.pdf"
   - encryptionIV: "1a2b3c4d5e6f..."
   - size, category, etc.
   ↓
8. File on disk is ENCRYPTED - unreadable
```

### File Download Process:
```
1. User clicks "Download" button
   ↓
2. Frontend requests: GET /api/files/:id
   ↓
3. Backend checks access permissions
   ↓
4. Read encrypted file from disk
   ↓
5. Retrieve IV from database
   ↓
6. Decrypt file using AES-256-CBC + IV
   ↓
7. Send decrypted file to user
   ↓
8. Browser downloads original file
```

---

## 🛠️ Encryption Functions

### Available Functions (`server/utils/encryption.js`):

#### 1. `encrypt(text)`
- Encrypts text strings
- Returns: `"iv:encryptedData"` format
- Used for: Patient records, medical notes

#### 2. `decrypt(text)`
- Decrypts text strings
- Input: `"iv:encryptedData"` format
- Returns: Original plain text

#### 3. `encryptFile(buffer)`
- Encrypts file buffers
- Returns: `{ encryptedData, iv }`
- Used for: Medical files, documents, images

#### 4. `decryptFile(buffer, ivHex)`
- Decrypts file buffers
- Requires: Encrypted buffer + IV
- Returns: Original file buffer

#### 5. `hash(data)`
- Creates SHA-256 hash
- One-way (cannot decrypt)
- Used for: Checksums, verification

#### 6. `generateToken(length)`
- Generates random tokens
- Used for: Unique filenames, session tokens

---

## 🔒 Security Features

### 1. **Unique IV Per File**
- Every encrypted file has a unique IV
- Prevents pattern analysis attacks
- Stored separately in database

### 2. **Access Control**
- Users can only decrypt their own files
- Doctors see only assigned files
- Admin has full access

### 3. **Encrypted Storage**
- Files on disk are ENCRYPTED
- Database stores encryption metadata
- Key never stored with data

### 4. **Secure Transmission**
- HTTPS recommended for production
- CORS configured for authorized origins
- JWT tokens for authentication

---

## 📊 What's NOT Encrypted

### Plain Text (for functionality):
- User names (for display)
- Patient first/last names (for search)
- File categories (for filtering)
- Timestamps
- IDs and references

**Why?** These fields need to be searchable and indexable by the database.

---

## 🎯 Encryption Strength

### AES-256-CBC Specifications:
- **Key Space:** 2^256 possible keys
- **Brute Force Time:** 
  - With current technology: Billions of years
  - Used by governments and military
- **Standard:** NIST approved, FIPS 197 compliant

### Comparison:
| Algorithm | Key Size | Security Level |
|-----------|----------|----------------|
| AES-128   | 128 bits | Strong         |
| AES-192   | 192 bits | Very Strong    |
| **AES-256** | **256 bits** | **Military Grade** |

---

## 🧪 Testing Encryption

### Verify Encryption Works:
1. Upload a file
2. Check `uploads/` folder → File is unreadable gibberish
3. Check database → See encrypted filename + IV
4. Download file → Gets decrypted automatically
5. Original file intact!

### Check Encrypted Files:
```bash
# Navigate to uploads folder
cd uploads

# Try to open an encrypted file - it will be unreadable!
# File appears as random binary data
```

---

## 📝 Code Examples

### Encrypt Patient Data:
```javascript
const { encrypt } = require('../utils/encryption');

// Encrypting sensitive field
patient.ssn = encrypt('123-45-6789');
patient.contact.phone = encrypt('+1-555-0123');

// Stored as: "iv:encryptedData" format
```

### Decrypt Patient Data:
```javascript
const { decrypt } = require('../utils/encryption');

// Decrypting when reading
const realSSN = decrypt(patient.ssn);
const realPhone = decrypt(patient.contact.phone);
```

### File Upload with Encryption:
```javascript
// In routes/files.js
const { encryptFile } = require('../utils/encryption');

// Upload handler
const { encryptedData, iv } = encryptFile(req.file.buffer);
await fs.writeFile(filePath, encryptedData);

// Store IV in database
fileRecord.encryptionIV = iv;
```

---

## 🔐 Summary

Your system implements **3 layers of encryption**:

1. **File Encryption (AES-256-CBC)**
   - Medical documents, images, PDFs
   - Unique IV per file
   - Stored encrypted on disk

2. **Data Encryption (AES-256-CBC)**
   - Patient records
   - Medical history
   - Insurance information

3. **Password Hashing (bcrypt)**
   - User passwords
   - One-way encryption
   - 10 salt rounds

### Security Rating: ⭐⭐⭐⭐⭐
**Military-grade encryption protecting sensitive medical data!**

---

## 📚 Additional Resources

- **AES Standard:** [NIST FIPS 197](https://csrc.nist.gov/publications/detail/fips/197/final)
- **Node.js Crypto:** [Official Docs](https://nodejs.org/api/crypto.html)
- **HIPAA Compliance:** [HHS.gov](https://www.hhs.gov/hipaa/index.html)

---

**Last Updated:** October 23, 2025
**System Version:** 1.0.0
**Encryption Standard:** AES-256-CBC + bcrypt
