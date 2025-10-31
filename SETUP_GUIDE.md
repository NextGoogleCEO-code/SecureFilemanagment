# Secure Medical File Management System - Setup Guide

## 🚀 Quick Start

Follow these steps to get your secure medical file management system up and running:

### Step 1: Install Backend Dependencies

```powershell
npm install
```

### Step 2: Install Frontend Dependencies

```powershell
cd client
npm install
cd ..
```

### Step 3: Configure Environment Variables

The `.env` file is already created. **IMPORTANT**: Before going to production, you must:

1. Generate a secure JWT secret:
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

2. Generate a secure encryption key (64 characters):
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

3. Generate a secure encryption IV (32 characters):
```powershell
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

Update these values in your `.env` file.

### Step 4: Create Upload Directory

```powershell
mkdir uploads
```

### Step 5: Start the Application

#### Option A: Development Mode (Recommended)
Runs both backend and frontend concurrently:
```powershell
npm run dev
```

#### Option B: Separate Terminals
Terminal 1 (Backend):
```powershell
npm run server
```

Terminal 2 (Frontend):
```powershell
npm run client
```

### Step 6: Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Health Check**: http://localhost:5000/api/health

## 👤 Creating Your First User

### Option 1: Using the UI
1. Navigate to http://localhost:3000
2. Click "Register here"
3. Fill in your details:
   - Name
   - Email
   - Password
   - Role (user, doctor, nurse, or admin)

### Option 2: Using API (Postman/curl)

```powershell
curl -X POST http://localhost:5000/api/auth/register `
  -H "Content-Type: application/json" `
  -d '{\"name\":\"Dr. John Doe\",\"email\":\"john@hospital.com\",\"password\":\"secure123\",\"role\":\"doctor\"}'
```

## 📊 Sample Data

### Create a Hospital

```powershell
$token = "YOUR_JWT_TOKEN_HERE"

curl -X POST http://localhost:5000/api/hospitals `
  -H "Authorization: Bearer $token" `
  -H "Content-Type: application/json" `
  -d '{\"name\":\"City General Hospital\",\"contact\":{\"phone\":\"+1234567890\",\"email\":\"info@citygen.com\"},\"address\":{\"city\":\"New York\",\"state\":\"NY\",\"zipCode\":\"10001\"}}'
```

### Create a Patient

```powershell
curl -X POST http://localhost:5000/api/patients `
  -H "Authorization: Bearer $token" `
  -H "Content-Type: application/json" `
  -d '{\"firstName\":\"Jane\",\"lastName\":\"Smith\",\"dateOfBirth\":\"1990-01-15\",\"gender\":\"Female\",\"contact\":{\"phone\":\"5551234567\",\"email\":\"jane@email.com\"}}'
```

## 🔧 Troubleshooting

### MongoDB Connection Issues

If you see "MongoDB Connection Error":
1. Check your internet connection
2. Verify the MongoDB URI in `.env` file
3. Ensure your IP is whitelisted in MongoDB Atlas (0.0.0.0/0 for development)

### Port Already in Use

If port 5000 or 3000 is already in use:
```powershell
# Kill process on port 5000 (backend)
Get-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess | Stop-Process -Force

# Kill process on port 3000 (frontend)
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process -Force
```

### Permission Errors

Run your terminal as Administrator if you encounter permission issues.

## 🔐 Security Checklist

Before deploying to production:

- [ ] Change JWT_SECRET to a strong random value
- [ ] Change ENCRYPTION_KEY to a secure 64-character hex string
- [ ] Change ENCRYPTION_IV to a secure 32-character hex string
- [ ] Set NODE_ENV=production
- [ ] Enable HTTPS
- [ ] Set up proper CORS origins
- [ ] Configure MongoDB IP whitelist
- [ ] Set up regular backups
- [ ] Enable MongoDB authentication
- [ ] Set up rate limiting
- [ ] Configure file size limits
- [ ] Set up logging and monitoring

## 📝 Default Roles

- **user**: Basic access to view own records
- **nurse**: Can view and create patient records
- **doctor**: Full access to patient management and files
- **admin**: Full system access including hospital management

## 🎯 Key Features to Test

1. **User Registration & Login**
   - Register a new account
   - Login with credentials
   - View profile

2. **Patient Management**
   - Create patient with encrypted data
   - View patient list
   - View patient details (decrypted)
   - Update patient information

3. **File Upload & Management**
   - Upload medical file (PDF, image, document)
   - File is encrypted before storage
   - Download file (automatically decrypted)
   - View file list by patient

4. **Hospital Management** (Admin only)
   - Create hospital
   - View hospital list
   - Update hospital details

## 📚 API Documentation

Full API documentation is available in the README.md file.

## 🆘 Need Help?

Check the main README.md for:
- Complete API endpoint documentation
- Security details
- Deployment instructions
- Architecture overview

## 🎉 You're All Set!

Your secure medical file management system is now ready to use. All patient data and files are encrypted using AES-256 encryption, ensuring maximum security and HIPAA compliance.
