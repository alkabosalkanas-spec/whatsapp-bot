const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');

const client = new Client({
    authStrategy: new LocalAuth()
});

// أرقامك للإشعارات
const notifyNumbers = ["201030769583@c.us", "201023638607@c.us"];

// تحويل أي أرقام عربية إلى إنجليزية
function convertArabicNumbers(str) {
    const arabic = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
    const english = ['0','1','2','3','4','5','6','7','8','9'];
    let result = '';
    for (let char of str) {
        const index = arabic.indexOf(char);
        result += index > -1 ? english[index] : char;
    }
    return result;
}

// إزالة الهمزات وتوحيد الحروف
function normalizeArabic(str) {
    return str.replace(/إ|أ|آ/g, 'ا'); // يشيل الهمزات
}

// ظهور QR Code عند تشغيل البوت لأول مرة
client.on('qr', qr => {
    qrcode.generate(qr, { small: true });
});

// رسالة عند جاهزية البوت
client.on('ready', () => {
    console.log('✅ WhatsApp Bot Ready');
});

// استقبال الرسائل والرد عليها حسب الشروط
client.on('message', message => {
    console.log(`Message from ${message.from}: ${message.body}`);

    // تجهيز النص
    let text = normalizeArabic(message.body.trim()); // توحيد الهمزات
    text = convertArabicNumbers(text); // تحويل أي أرقام عربية لإنجليزية
    text = text.replace(/[،,.]/g, ','); // تحويل الفواصل والنقاط لفاصلة إنجليزية

    const textLower = text.toLowerCase();

    // الأنواع المسموح بها (بعد التوحيد)
    const actions = ["تسريع", "تعويض", "اعادة تعبئة", "الغاء"];

    // تقسيم الطلبات لو أكثر من واحد مفصول بفواصل أو نقاط
    const numbers = textLower.split(',')
        .map(t => t.match(/\d+/g))
        .filter(Boolean)
        .flat();

    // حالة: كلمة واحدة فقط بدون رقم → نرسل تعليمات
    if (actions.includes(textLower) && numbers.length === 0) {
        setTimeout(() => {
            message.reply(`🌟 مرحبا بك في سيرفر الكابوس  

🤖 انا دعم ريبوت ذكي (AI) لاستلام الطلبات فورياً  طلبات تسريع أو إلغاء أو تعويض أو إعادة تعبئة لتلقي الطلبات بشكل اسرع وارسالها للقسم المختص مباشرة  

✅ لإرسال طلب، اكتب رقم الطلب متبوعاً بنوع المشكلة: تسريع / إلغاء / تعويض / إعادة تعبئة  

📌 مثال:  
12345 تسريع  

لو أكثر من طلب، افصلهم بفاصلة أو نقطة:  
515615,35212 تعويض`);
        }, Math.floor(Math.random() * 2000) + 1000);
        return;
    }

    // حالة: كلمة + رقم → نرسل تأكيد استلام الطلب وحفظ الطلب في الملف
    if (numbers.length > 0 && actions.some(a => textLower.includes(a))) {
        const order_nums = numbers.join(',');
        let action = actions.find(a => textLower.includes(a));

        const replyText = `🌟 مرحبا بك في سيرفر الكابوس  

🤖 انا دعم ريبوت ذكي (AI) لاستلام الطلبات فورياً 

✅ تم استلام طلبك وتم توجية للفحص  (${order_nums}) ل${action}  

📌 سنبذل أقصى جهدنا لإتمام الطلب في أقرب وقت ممكن  
💎 شكراً لاستخدامك سيرفر الكابوس 💎`;

        // إرسال الرد للعميل بعد تأخير عشوائي 1-3 ثواني
        setTimeout(() => {
            message.reply(replyText);
        }, Math.floor(Math.random() * 2000) + 1000);

        // إشعار لك على أرقامك بعد 2-4 ثواني لتظهر طبيعي
        const notifyText = `📢 تم استلام طلب جديد (${order_nums}) نوعه: ${action}`;
        notifyNumbers.forEach(num => {
            setTimeout(() => {
                client.sendMessage(num, notifyText);
            }, Math.floor(Math.random() * 2000) + 2000);
        });

        // حفظ الطلب في الملف المناسب
        const fileNameSafe = action.replace(/ /g, "_");
        const filePath = path.join(__dirname, `${fileNameSafe}.txt`);
        fs.appendFile(filePath, order_nums + ',', err => {
            if (err) console.error(`خطأ في حفظ الطلب: ${err}`);
        });
    }

    // أي رسالة عامة أخرى → لا يرد
});

// تشغيل البوت
client.initialize();
