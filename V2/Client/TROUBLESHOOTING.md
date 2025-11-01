# Troubleshooting Guide

## ❌ "Failed to initialize game" Error

### Problem
You see a loading screen with "Failed to initialize game" error.

### Most Common Cause: Using file:// Protocol

**You're probably opening the HTML file directly by double-clicking it.**

#### Why This Doesn't Work:
- Browsers block JavaScript modules loaded from `file://` for security
- CORS restrictions prevent resource loading
- Modern web features require HTTP/HTTPS protocol

#### ✅ SOLUTION: Use a Web Server

Choose ONE of these methods:

#### Method 1: Python (Easiest)
```bash
# Navigate to the client folder
cd V2/Client

# Start server (Python 3)
python -m http.server 8000

# Or Python 2
python -m SimpleHTTPServer 8000
```

Then open in browser: **http://localhost:8000**

#### Method 2: Node.js
```bash
# Install http-server globally
npm install -g http-server

# Navigate to client folder
cd V2/Client

# Start server
http-server -p 8000
```

Then open: **http://localhost:8000**

#### Method 3: PHP
```bash
cd V2/Client
php -S localhost:8000
```

#### Method 4: VS Code Live Server
1. Install "Live Server" extension
2. Right-click `index.html`
3. Select "Open with Live Server"

---

## 🔍 Diagnostic Steps

### Step 1: Check Your URL

Look at your browser's address bar:

❌ **WRONG:**
```
file:///C:/workspace/helbeathe/V2/Client/index.html
```

✅ **CORRECT:**
```
http://localhost:8000/index.html
```

### Step 2: Run Diagnostics

1. Start your web server
2. Open: `http://localhost:8000/test-setup.html`
3. Click "Run Diagnostics"
4. Check for any red ✗ marks

### Step 3: Check Browser Console

1. Press **F12** to open Developer Tools
2. Click the **Console** tab
3. Look for error messages (red text)
4. Common errors and solutions below

---

## 🐛 Common Errors & Solutions

### Error: "Failed to load module"
```
Failed to load resource: net::ERR_FILE_NOT_FOUND
```

**Cause:** Using file:// protocol

**Solution:** Use a web server (see above)

---

### Error: "CORS policy"
```
Access to script at 'file://...' from origin 'null' has been blocked by CORS policy
```

**Cause:** Browser security blocking file:// access

**Solution:** Use a web server (see above)

---

### Error: "Canvas element not found"
```
Canvas element not found
```

**Cause:** HTML not fully loaded

**Solution:** Already handled in code, but ensure you're using the correct index.html

---

### Error: "AudioContext was not allowed to start"
```
The AudioContext was not allowed to start
```

**Cause:** Browser requires user interaction before playing audio

**Solution:** This is normal - audio will work after you click/interact with the page

---

### Error: "TypeError: Cannot read property 'getContext' of null"

**Cause:** Canvas element not found or JavaScript loaded before HTML

**Solution:** Ensure proper script loading order (already configured in index.html)

---

## 🖥️ Browser Compatibility

### ✅ Recommended Browsers:
- **Chrome** 90+ (Best performance)
- **Firefox** 88+
- **Edge** 90+
- **Safari** 14+

### ⚠️ Known Issues:
- **Internet Explorer**: NOT supported (use Edge)
- **Old browsers**: May lack Web Audio API or Canvas features

### Check Your Browser:
1. Open test-setup.html
2. Run diagnostics
3. All tests should be green ✓

---

## 📱 Mobile/Tablet Issues

### Touch Not Working
- Touch support is included
- Try refreshing the page
- Check console for errors

### Performance Issues
- Mobile devices are slower
- Reduce game resolution in Constants.js
- Close other apps

---

## 🔧 Advanced Troubleshooting

### Clear Browser Cache
```
Windows: Ctrl + Shift + Delete
Mac: Cmd + Shift + Delete
```
Or use hard refresh: **Ctrl + F5** (Cmd + Shift + R on Mac)

### Check Network Tab
1. Open F12 Developer Tools
2. Go to **Network** tab
3. Refresh page
4. Check if all .js files load successfully (status 200)

### Verify File Structure
Ensure you have:
```
V2/Client/
├── index.html
├── src/
│   ├── core/
│   │   ├── Constants.js
│   │   └── Utils.js
│   ├── graphics/
│   ├── systems/
│   └── ...
└── tests/
```

### Check File Permissions
Ensure all files are readable:
```bash
# On Linux/Mac
chmod -R 755 V2/Client/
```

---

## 📊 Performance Issues

### Low FPS
- Check FPS counter in top-left
- Expected: 60 FPS
- If lower:
  1. Close other browser tabs
  2. Check CPU usage
  3. Try different browser
  4. Reduce screen resolution in Constants.js

### High Memory Usage
- Normal: 50-100 MB
- High: 500+ MB
- Solutions:
  1. Refresh page
  2. Clear browser cache
  3. Check for memory leaks in console

---

## 🎯 Quick Fixes Checklist

- [ ] Using web server (NOT file://)
- [ ] URL starts with http://localhost
- [ ] All .js files in correct folders
- [ ] Browser is up-to-date
- [ ] JavaScript enabled in browser
- [ ] No errors in console (F12)
- [ ] test-setup.html shows all green ✓
- [ ] Canvas test displays colors

---

## 🆘 Still Not Working?

### 1. Test with Simple File

Create `V2/Client/test-simple.html`:
```html
<!DOCTYPE html>
<html>
<head><title>Simple Test</title></head>
<body>
    <h1>If you see this, web server works!</h1>
    <canvas id="c" width="200" height="200"></canvas>
    <script>
        const canvas = document.getElementById('c');
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'red';
        ctx.fillRect(0, 0, 200, 200);
        console.log('JavaScript works!');
    </script>
</body>
</html>
```

Open: `http://localhost:8000/test-simple.html`

If you see a red square, your setup works!

### 2. Check Specific Errors

Copy the EXACT error message from console and:
1. Read the error carefully
2. Check line number
3. Check file name
4. Compare with source code

### 3. Verify Web Server

Test if server is running:
```bash
# In another terminal/command prompt
curl http://localhost:8000/index.html
```

Should return HTML content.

### 4. Try Different Port

Maybe port 8000 is in use:
```bash
python -m http.server 3000
```

Then use: `http://localhost:3000`

---

## 💡 Tips

- **Always use a web server** - Cannot stress this enough!
- **Check console first** - F12 → Console tab
- **Read error messages** - They usually tell you exactly what's wrong
- **Try test-setup.html** - Diagnoses most issues
- **Use modern browser** - Chrome/Firefox/Edge latest versions

---

## 📚 Additional Resources

- **README.md** - Full documentation
- **QUICKSTART.md** - 5-minute setup
- **test-setup.html** - Diagnostic tool
- **Browser DevTools** - F12 for debugging

---

## ✅ Success Checklist

You know it's working when:
- [ ] URL shows `http://localhost:8000`
- [ ] Console has no red errors
- [ ] You see "Helbreath Web Client" on screen
- [ ] FPS counter shows in top-left
- [ ] test-setup.html shows all green ✓
- [ ] Pressing ENTER changes screen

If all above are ✓, you're ready to go! 🎮

---

**Remember: The #1 issue is always using file:// instead of http://!**

Use a web server! 🚀

