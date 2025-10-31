# 🔐 Security & Encryption Documentation

## Overview

This system implements multiple layers of security to ensure patient data confidentiality and protect against breaches. The privacy-first design encrypts sensitive data before storage without relying solely on access-based controls.

## Encryption Architecture

### AES-256-CBC Encryption

All sensitive data is encrypted using **AES-256-CBC** (Advanced Encryption Standard with 256-bit key in Cipher Block Chaining mode), which is:
- **FIPS 140-2 compliant**
- **NSA approved** for TOP SECRET information
- **HIPAA compliant** for medical records

### Key Components

#### 1. Encryption Key
- **Length**: 256 bits (32 bytes)
- **Format**: Hexadecimal string (64 characters)
- **Storage**: Environment variable (`ENCRYPTION_KEY`)
- **Rotation**: Should be rotated periodically

```javascript
// Generate new encryption key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### 2. Initialization Vector (IV)
- **Length**: 16 bytes per encryption operation
- **Purpose**: Ensures same plaintext encrypts to different ciphertext
- **Generation**: Randomly generated for each encryption
- **Storage**: Stored with encrypted data

#### 3. Encrypted Data Format

**Text Data**: `IV:EncryptedData`
```
Example: "a1b2c3d4e5f6....:e9f8d7c6b5a4...."
```

**File Data**: Separate IV storage in database
```javascript
{
  encryptedData: Buffer,
  encryptionIV: "hexadecimal_string"
}
```

## What Gets Encrypted

### Patient Data
✅ **Encrypted Fields**:
- Social Security Number (SSN)
- Phone numbers
- Email addresses
- Street addresses
- Emergency contact information
- Medical allergies
- Chronic conditions
- Current medications
- Past surgeries details
- Family medical history
- Insurance information
- Patient notes

❌ **Not Encrypted** (needed for search/filtering):
- First name
- Last name
- Date of birth
- Gender
- City, State, Country
- Assigned hospital/doctor IDs

### File Encryption
✅ **Fully Encrypted**:
- File contents (PDF, images, documents)
- Original filename is stored in database only
- Encrypted filename on disk is randomized

## Encryption Process

### Text Encryption Flow

```
Plaintext → UTF-8 Encoding → AES-256-CBC Encryption → Hex Encoding → "IV:EncryptedData"
```

**Code Example**:
```javascript
function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}
```

### Text Decryption Flow

```
"IV:EncryptedData" → Split IV and Data → Hex Decoding → AES-256-CBC Decryption → UTF-8 Decoding → Plaintext
```

**Code Example**:
```javascript
function decrypt(text) {
  const parts = text.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const encryptedText = parts[1];
  const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
```

### File Encryption Flow

```
File Upload → Buffer → AES-256-CBC Encryption → Save to Disk (encrypted)
                ↓
         Store IV in Database
```

### File Decryption Flow

```
Read Encrypted File from Disk → Get IV from Database → AES-256-CBC Decryption → Send to Client
```

## Authentication & Authorization

### JWT (JSON Web Tokens)

**Token Structure**:
```javascript
{
  id: user._id,
  email: user.email,
  role: user.role,
  exp: timestamp + 7days
}
```

**Token Storage**:
- Client: `localStorage.setItem('token', token)`
- Server: Validated on every protected route

**Password Hashing**:
- Algorithm: **bcrypt**
- Salt Rounds: 10
- One-way hash (cannot be reversed)

### Role-Based Access Control (RBAC)

| Role | Permissions |
|------|------------|
| **user** | View own records only |
| **nurse** | Create/view patients, upload files |
| **doctor** | Full patient management, file access |
| **admin** | Full system access, hospital management |

## Security Headers (Helmet.js)

Automatically configured HTTP security headers:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security` (HTTPS)

## Rate Limiting

**Configuration**:
- Window: 15 minutes
- Max Requests: 100 per IP
- Prevents: Brute force attacks

## Data Flow Security

### 1. Patient Creation
```
Client → JSON (plaintext) → Server
         ↓
    Encrypt sensitive fields
         ↓
    Save to MongoDB (encrypted)
```

### 2. Patient Retrieval
```
MongoDB (encrypted) → Server
         ↓
    Decrypt sensitive fields
         ↓
    Send to Client → Display (plaintext)
```

### 3. File Upload
```
Client → File → Server (buffer)
         ↓
    Encrypt file content
         ↓
    Save to disk with random name
         ↓
    Store metadata + IV in MongoDB
```

### 4. File Download
```
Request file → Get metadata from MongoDB
         ↓
    Read encrypted file from disk
         ↓
    Decrypt using stored IV
         ↓
    Send to client → Browser displays/downloads
```

## Database Security

### MongoDB

**Connection Security**:
- TLS/SSL encryption in transit
- Authentication required
- IP whitelist enabled

**At-Rest Encryption**:
- MongoDB Atlas: Encrypted by default
- Sensitive fields: Additional application-level encryption

## Audit Logging

File access is automatically logged:
```javascript
{
  user: userId,
  accessedAt: timestamp,
  action: 'viewed' | 'downloaded' | 'updated' | 'deleted'
}
```

## Compliance

### HIPAA (Health Insurance Portability and Accountability Act)

✅ **Met Requirements**:
- Encryption at rest (AES-256)
- Encryption in transit (HTTPS)
- Access controls (JWT + RBAC)
- Audit logs
- Data integrity

### GDPR Considerations

✅ **Privacy by Design**:
- Data minimization
- Encryption by default
- Right to be forgotten (soft delete)
- Data portability

## Best Practices Implemented

1. ✅ **Encryption at Rest**: All sensitive data encrypted before database storage
2. ✅ **Encryption in Transit**: HTTPS/TLS for all communications
3. ✅ **Unique IVs**: Every encryption uses a new random IV
4. ✅ **Secure Key Storage**: Keys in environment variables, never in code
5. ✅ **Password Hashing**: bcrypt with salt, not reversible
6. ✅ **Token Expiration**: JWT tokens expire after 7 days
7. ✅ **Rate Limiting**: Prevents brute force attacks
8. ✅ **Security Headers**: Helmet.js protection
9. ✅ **Input Validation**: All inputs validated
10. ✅ **Audit Logging**: File access tracked

## Security Recommendations for Production

### Critical Actions

1. **Rotate Encryption Keys**
   ```bash
   # Generate new key
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

2. **Enable HTTPS**
   - Use Let's Encrypt for free SSL certificates
   - Enforce HTTPS-only access

3. **MongoDB Security**
   - Enable authentication
   - Use strong passwords
   - Whitelist specific IPs only
   - Enable audit logging

4. **Environment Variables**
   - Never commit `.env` to version control
   - Use secrets management (AWS Secrets Manager, Azure Key Vault)

5. **Regular Backups**
   - Daily encrypted backups
   - Test restore procedures
   - Keep backups in separate location

6. **Monitoring & Alerts**
   - Set up error tracking (Sentry)
   - Monitor failed login attempts
   - Alert on unusual access patterns

7. **Regular Security Audits**
   - Dependency updates (`npm audit`)
   - Penetration testing
   - Code security reviews

### Key Rotation Strategy

**When to Rotate**:
- Every 90 days (recommended)
- After security incident
- After employee departure
- Before major releases

**How to Rotate**:
1. Generate new encryption key
2. Decrypt all data with old key
3. Re-encrypt with new key
4. Update environment variable
5. Restart application

⚠️ **Warning**: Key rotation requires careful planning and testing!

## Threat Model

### Protected Against

✅ Database breach → Data is encrypted
✅ SQL injection → Using Mongoose ORM
✅ XSS attacks → Input sanitization
✅ CSRF → Token-based auth
✅ Brute force → Rate limiting
✅ Man-in-the-middle → HTTPS/TLS

### Still Vulnerable To

⚠️ Compromised encryption keys
⚠️ Social engineering
⚠️ Physical server access
⚠️ Compromised user credentials (phishing)

**Mitigation**: Follow all production security recommendations above.

## Emergency Response

### If Encryption Key is Compromised

1. 🚨 **Immediate Actions**:
   - Rotate encryption key immediately
   - Force all users to re-login
   - Review access logs
   - Notify security team

2. 📋 **Incident Response**:
   - Document timeline
   - Identify scope of breach
   - Re-encrypt all affected data
   - Notify affected parties (if required by law)

3. 🔍 **Post-Incident**:
   - Conduct security audit
   - Implement additional controls
   - Update security procedures

## Additional Resources

- [NIST Encryption Standards](https://csrc.nist.gov/projects/cryptographic-standards-and-guidelines)
- [HIPAA Security Rule](https://www.hhs.gov/hipaa/for-professionals/security/index.html)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)

---

**Remember**: Security is not a one-time setup—it's an ongoing process. Stay vigilant and keep your system updated!
