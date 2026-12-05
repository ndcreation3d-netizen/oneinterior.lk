# ONE INTERIOR — GitHub & Live Hosting මාර්ගෝපදේශය

## ඇයි GitHub Pages වල `README.md` පෙන්නුවේ?
GitHub Pages වෙතින් default විදිහට බලන්නේ root folder එකේ `index.html` ඇත්ද කියලයි. අපේ Node.js app එකේ files `public/` තුළ තිබුණු නිසා GitHub Pages විසින් `README.md` පිටුව පෙන්නුවා.

මෙම ගැටළුව විසඳා **දෙආකාරයකින්ම** ඔබේ වෙබ් අඩවිය live කරන්න පුළුවන් විදිහට සකසා ඇත:

---

## ක්‍රමය A: GitHub Pages (`ndcreation3d-netizen.github.io/oneinterior.lk/`) මත වෙබ් අඩවිය පෙන්වීම
*(මෙහිදී `docs/` folder එකේ static portfolio එක run වේ — PIN සහ inquiries ඉවත් කර ආරක්ෂිතව export කර ඇත.)*

1. **[ONE-INTERIOR-GitHub-Ready.zip](ONE-INTERIOR-GitHub-Ready.zip)** ගොනුව extract කර **`docs/`**, **`render.yaml`**, **`server.js`**, **`package.json`**, **`public/`**, **`data/`** ඇතුළු සියලුම files GitHub repository (`ndcreation3d-netizen/oneinterior.lk`) වෙත upload කරන්න.
2. GitHub repository එකේ **Settings → Pages** වෙත යන්න.
3. **Build and deployment → Source** ලෙස *Deploy from a branch* තෝරන්න.
4. **Branch** යටතේ **`main`** සහ folder එක **`/docs`** ලෙස තෝරා **Save** click කරන්න.
5. විනාඩි 1–2කින් **`https://ndcreation3d-netizen.github.io/oneinterior.lk/`** refresh කළ විට **ONE INTERIOR** සම්පූර්ණ වෙබ් අඩවිය දිස්වේ!

> *සටහන:* ඔබ පසුව local `http://localhost:3000/admin` මගින් අලුත් photos හෝ projects add කළහොත්, **`Export-GitHub-Pages.bat`** run කර `docs/` folder එක නැවත GitHub වෙත upload කළ යුතුය.

---

## ක්‍රමය B: Live `/admin` Photo Upload සමඟ Full Node.js Website එක Host කිරීම (**Render / Railway**)
ඔබට internet එකේ live `/admin` එකෙන් කෙලින්ම photos upload කර auto-update වෙන්න ඕන නම්, **Render.com** හෝ **Railway.app** භාවිතා කරන්න (`render.yaml` file එක දැනටමත් ඇතුළත් කර ඇත):
1. [render.com](https://render.com) වෙත ඔබේ GitHub account එකෙන් sign in වන්න.
2. **New + → Blueprint** (හෝ **Web Service**) තෝරා `ndcreation3d-netizen/oneinterior.lk` repository එක connect කරන්න.
3. Start Command එක `node server.js` ලෙස ලබා දෙන්න.
4. Environment Variables වල `ADMIN_PIN` ඔබේ PIN එකට සකසන්න.
