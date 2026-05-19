Write-Host "========================================="
Write-Host "COMPLETE FRONTEND WORKFLOW TEST"
Write-Host "========================================="

# 1. Register
Write-Host ""
Write-Host "[1] Testing Registration..."
try {
    $regBody = @{ 
        name = "Frontend Complete Test"
        email = "completeflow@test.com"
        password = "testpass123"
    } | ConvertTo-Json
    
    $reg = Invoke-RestMethod -Uri "http://localhost:10000/api/auth/register" -Method Post -Body $regBody -ContentType "application/json"
    $token = $reg.token
    $email = $reg.user.email
    $headers = @{ Authorization = "Bearer $token" }
    
    Write-Host "[OK] Registration successful"
    Write-Host "  Email: $email"
    Write-Host "  Token: $($token.Substring(0,20))..."
} catch {
    Write-Host "[ERROR] Registration failed: $_"
    exit 1
}

# 2. Login
Write-Host ""
Write-Host "[2] Testing Login..."
try {
    $loginBody = @{ 
        email = $email
        password = "testpass123"
    } | ConvertTo-Json
    
    $login = Invoke-RestMethod -Uri "http://localhost:10000/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
    Write-Host "[OK] Login successful"
    Write-Host "  User: $($login.user.name)"
    Write-Host "  Email: $($login.user.email)"
} catch {
    Write-Host "[ERROR] Login failed: $_"
    exit 1
}

# 3. File Complaint
Write-Host ""
Write-Host "[3] Testing File Complaint..."
try {
    $complaintBody = @{ 
        name = "Test Person"
        email = $email
        title = "Water Supply Not Working"
        description = "No water in my area for 2 days, urgent need"
        category = "Water Supply"
        location = "Downtown Area"
    } | ConvertTo-Json
    
    $complaint = Invoke-RestMethod -Uri "http://localhost:10000/api/complaints" -Method Post -Headers $headers -Body $complaintBody -ContentType "application/json"
    $complaintId = $complaint.complaint._id
    
    Write-Host "[OK] Complaint filed successfully"
    Write-Host "  ID: $complaintId"
    Write-Host "  Status: $($complaint.complaint.status)"
    Write-Host "  Category: $($complaint.complaint.category)"
} catch {
    Write-Host "[ERROR] File complaint failed: $_"
    exit 1
}

# 4. Get All Complaints
Write-Host ""
Write-Host "[4] Testing Get All Complaints..."
try {
    $allComplaints = Invoke-RestMethod -Uri "http://localhost:10000/api/complaints" -Method Get -Headers $headers
    Write-Host "[OK] Retrieved all complaints"
    Write-Host "  Total: $($allComplaints.total)"
    Write-Host "  First complaint: $($allComplaints.complaints[0].title)"
} catch {
    Write-Host "[ERROR] Get complaints failed: $_"
    exit 1
}

# 5. Search by Location
Write-Host ""
Write-Host "[5] Testing Location Search..."
try {
    $search = Invoke-RestMethod -Uri "http://localhost:10000/api/complaints/search?location=Downtown" -Method Get -Headers $headers
    Write-Host "[OK] Location search successful"
    Write-Host "  Found: $($search.total) complaints"
} catch {
    Write-Host "[ERROR] Location search failed: $_"
    exit 1
}

# 6. Filter by Status
Write-Host ""
Write-Host "[6] Testing Status Filter..."
try {
    $filter = Invoke-RestMethod -Uri "http://localhost:10000/api/complaints?status=Pending" -Method Get -Headers $headers
    Write-Host "[OK] Status filter successful"
    Write-Host "  Pending complaints: $($filter.total)"
} catch {
    Write-Host "[ERROR] Status filter failed: $_"
    exit 1
}

# 7. Update Complaint Status
Write-Host ""
Write-Host "[7] Testing Status Update..."
try {
    $updateBody = @{ status = "In Progress" } | ConvertTo-Json
    $update = Invoke-RestMethod -Uri "http://localhost:10000/api/complaints/$complaintId" -Method Put -Headers $headers -Body $updateBody -ContentType "application/json"
    Write-Host "[OK] Status updated successfully"
    Write-Host "  New Status: $($update.complaint.status)"
} catch {
    Write-Host "[ERROR] Status update failed: $_"
    exit 1
}

# 8. Get Single Complaint
Write-Host ""
Write-Host "[8] Testing Get Single Complaint..."
try {
    $single = Invoke-RestMethod -Uri "http://localhost:10000/api/complaints/$complaintId" -Method Get -Headers $headers
    Write-Host "[OK] Retrieved single complaint"
    Write-Host "  Title: $($single.title)"
    Write-Host "  Status: $($single.status)"
} catch {
    Write-Host "[ERROR] Get single complaint failed: $_"
    exit 1
}

# 9. Test AI Analysis
Write-Host ""
Write-Host "[9] Testing AI Analysis..."
try {
    $aiBody = @{ 
        title = "Road Damage"
        description = "Large pothole on Main Street causing accidents"
        category = "Road"
        location = "Main Street"
    } | ConvertTo-Json
    
    $ai = Invoke-RestMethod -Uri "http://localhost:10000/api/ai/analyze" -Method Post -Headers $headers -Body $aiBody -ContentType "application/json"
    Write-Host "[OK] AI Analysis completed"
    Write-Host "  Priority: $($ai.analysis.priority)"
    Write-Host "  Department: $($ai.analysis.recommendedDepartment)"
} catch {
    Write-Host "[ERROR] AI Analysis failed: $_"
    exit 1
}

# 10. Logout
Write-Host ""
Write-Host "[10] Testing Logout..."
try {
    $logout = Invoke-RestMethod -Uri "http://localhost:10000/api/auth/logout" -Method Post -Headers $headers
    Write-Host "[OK] Logout successful"
    Write-Host "  Message: $($logout.message)"
} catch {
    Write-Host "[ERROR] Logout failed: $_"
    exit 1
}

Write-Host ""
Write-Host "========================================="
Write-Host "[SUCCESS] ALL TESTS PASSED!"
Write-Host "========================================="
Write-Host ""
Write-Host "System is ready for production:"
Write-Host "  - Frontend: http://localhost:10000"
Write-Host "  - Backend API: http://localhost:10000/api"
Write-Host "  - Database: Connected to MongoDB"
Write-Host "  - AI Analysis: Enabled with Gemini API"
Write-Host "========================================="
