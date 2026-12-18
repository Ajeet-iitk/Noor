/* ==========================================================================
   NOOR — content data (constellations, secrets, trails, chapters, music)
   ========================================================================== */
(function () {
  const L = (en, hi, hing) => ({ en, hi, hing });

  const constellations = [
    {
      id: 'bindu', req: 400,
      name: L('Bindu', 'बिंदु', 'Bindu'),
      sub: L('The Seed', 'बीज', 'The Seed'),
      lore: L(
        'Before the first star, there was a point that dared to shine. Everything begins as a maybe.',
        'पहले तारे से भी पहले एक बिंदु था, जिसने चमकने की हिम्मत की। हर चीज़ एक “शायद” से शुरू होती है।',
        'Pehle star se bhi pehle ek Bindu tha, jisne chamakne ki himmat ki. Sab kuch ek “maybe” se start hota hai.'
      ),
      pts: [[50, 30], [36, 44], [50, 58], [64, 44], [50, 14], [50, 86]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [0, 5]]
    },
    {
      id: 'kiran', req: 1000,
      name: L('Kiran', 'किरण', 'Kiran'),
      sub: L('The First Ray', 'पहली किरण', 'The First Ray'),
      lore: L(
        'One ray is enough to file a complaint against the dark.',
        'अँधेरे पर दावा ठोकने के लिए एक किरण ही काफ़ी है।',
        'Andhere ko jawab dene ke liye ek Kiran kaafi hai. Seriously, ek.'
      ),
      pts: [[10, 52], [30, 46], [46, 36], [62, 24], [82, 12], [52, 54], [70, 60], [92, 50]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7]]
    },
    {
      id: 'nadi', req: 1800,
      name: L('Nadi', 'नदी', 'Nadi'),
      sub: L('River of Stars', 'तारों की नदी', 'River of Stars'),
      lore: L(
        'The sky keeps a river that only the patient can see. It flows toward whoever looks up.',
        'आसमान में एक नदी बहती है, जो सिर्फ़ ठहरकर देखने वालों को दिखती है। वह उसी की ओर बहती है जो ऊपर उठता है।',
        'Aasmaan mein ek Nadi behti hai — sirf unhi ko dikhti hai jo ruk kar upar dekhte hain.'
      ),
      pts: [[8, 18], [22, 32], [36, 26], [48, 44], [62, 38], [74, 54], [88, 48], [94, 68]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]]
    },
    {
      id: 'hansa', req: 2800,
      name: L('Hansa', 'हंस', 'Hansa'),
      sub: L('The Silver Swan', 'चाँदी का हंस', 'The Silver Swan'),
      lore: L(
        'A silver swan crosses the quiet between two thoughts. Catch it and the noise falls away.',
        'दो ख़्यालों के बीच की ख़ामोशी पार करता है एक चाँदी का हंस। उसे पा लो, तो शोर गिर जाता है।',
        'Do thoughts ke beech ki silence paar karta hai ek silver Hansa. Mil gaya toh noise gayab.'
      ),
      pts: [[8, 58], [22, 44], [40, 40], [54, 24], [68, 14], [80, 22], [74, 32], [60, 40], [86, 46]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]]
    },
    {
      id: 'kamal', req: 4000,
      name: L('Kamal', 'कमल', 'Kamal'),
      sub: L('The Lotus', 'कमल', 'The Lotus'),
      lore: L(
        'Mud, water, and midnight — and still it opens. Softness is not surrender.',
        'कीचड़, पानी और आधी रात — फिर भी खिल उठता है। कोमलता हार नहीं होती।',
        'Mud, paani, aadhi raat — aur phir bhi khil jaata hai. Softness is not surrender, bro.'
      ),
      pts: [[50, 64], [36, 48], [50, 30], [64, 48], [22, 52], [36, 34], [50, 14], [64, 34], [78, 52], [50, 8]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 8], [2, 6]]
    },
    {
      id: 'mayur', req: 5500,
      name: L('Mayur', 'मयूर', 'Mayur'),
      sub: L('The Dancing Peacock', 'नाचता मोर', 'The Dancing Peacock'),
      lore: L(
        'When the peacock dances, a hundred eyes forget to be afraid.',
        'जब मोर नाचता है, तो सौ आँखें डरना भूल जाती हैं।',
        'Jab Mayur dance karta hai, toh sau aankhein darri hui hi reh jaati hain.'
      ),
      pts: [[50, 60], [50, 38], [18, 38], [8, 24], [28, 12], [50, 6], [72, 12], [92, 24], [82, 38], [42, 54], [58, 54]],
      lines: [[0, 1], [2, 1], [3, 2], [4, 3], [5, 4], [5, 6], [7, 6], [8, 7], [1, 8], [0, 9], [0, 10], [9, 10]]
    },
    {
      id: 'vayu', req: 7200,
      name: L('Vayu', 'वायु', 'Vayu'),
      sub: L('The Wind Chaser', 'पवन-दौड़', 'The Wind Chaser'),
      lore: L(
        'The wind never arrives; it only passes through. Let your heaviness go with it.',
        'हवा कभी आती नहीं, बस गुज़रती है। अपना बोझ उसके साथ बह जाने दो।',
        'Hawa kabhi arrive nahi karti, bas pass ho jaati hai. Apna bojh iske saath uda de.'
      ),
      pts: [[8, 26], [32, 12], [58, 20], [82, 16], [90, 8], [12, 42], [40, 32], [62, 40], [90, 34], [97, 26], [8, 62], [32, 54], [56, 62], [82, 56]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [8, 9], [10, 11], [11, 12], [12, 13]]
    },
    {
      id: 'saptarishi', req: 9200,
      name: L('Saptarishi', 'सप्तऋषि', 'Saptarishi'),
      sub: L('The Seven Sages', 'सात ऋषि', 'The Seven Sages'),
      lore: L(
        'Seven old lamps lean toward one another. Even sages need a constellation.',
        'सात पुराने दीप एक-दूसरे की ओर झुके हैं। ऋषियों को भी एक तारामंडल चाहिए होता है।',
        'Saat purane diye ek doosre ki taraf jhuke hain. Rishis ko bhi ek constellation chahiye hota hai.'
      ),
      pts: [[8, 36], [24, 22], [42, 28], [58, 18], [76, 22], [88, 42], [68, 52]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]
    },
    {
      id: 'shesha', req: 11500,
      name: L('Shesha', 'शेष', 'Shesha'),
      sub: L('The Endless Coil', 'अनंत कुंडलिनी', 'The Endless Coil'),
      lore: L(
        'The end is only a bend in something longer. Rest, then turn again.',
        'अंत किसी लंबी रेखा का बस एक मोड़ है। साँस लो, फिर मुड़ो।',
        'The end basically ek long line ka turn hai. Thoda rest kar, phir mud.'
      ),
      pts: [[8, 52], [22, 36], [40, 40], [56, 52], [70, 44], [76, 28], [64, 14], [46, 18], [38, 32], [50, 48], [66, 62], [82, 58], [92, 44], [88, 28], [74, 8]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14]]
    },
    {
      id: 'garuda', req: 14000,
      name: L('Garuda', 'गरुड़', 'Garuda'),
      sub: L('Wings of Dawn', 'भोर के पंख', 'Wings of Dawn'),
      lore: L(
        'Dawn does not knock. It arrives on wings wide enough to carry yesterday.',
        'भोर दरवाज़ा नहीं खटखटाती। वह उतने चौड़े पंखों पर आती है जो कल को भी ढो सकें।',
        'Dawn khatkhatati nahi. Woh itne bade wings pe aati hai ki kal ka bojh bhi carry ho jaye.'
      ),
      pts: [[50, 42], [50, 22], [30, 10], [10, 18], [6, 38], [22, 44], [38, 50], [70, 10], [90, 18], [94, 38], [78, 44], [62, 50], [50, 66], [44, 80], [56, 80]],
      lines: [[1, 0], [0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 0], [0, 12], [12, 13], [12, 14]]
    },
    {
      id: 'kaal', req: 17000,
      name: L('Kaal', 'काल', 'Kaal'),
      sub: L('The Wheel of Time', 'कालचक्र', 'The Wheel of Time'),
      lore: L(
        'The wheel turns for gods and grains of dust alike. What you do in this turn is yours.',
        'चक्र देवताओं और धूल के कणों के लिए एक ही घूमता है। इस चक्कर में तुम क्या करते हो, वह तुम्हारा है।',
        'Chakra gods aur dust particles ke liye same speed se ghoomta hai. Is turn mein tu kya karta hai, woh tera hai.'
      ),
      pts: [[50, 32], [50, 6], [73, 16], [82, 38], [68, 58], [32, 58], [18, 38], [27, 16]],
      lines: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 1], [0, 1], [0, 3], [0, 5], [0, 7]]
    },
    {
      id: 'noor', req: 21000,
      name: L('Noor', 'नूर', 'Noor'),
      sub: L('The Infinite Light', 'अनंत प्रकाश', 'The Infinite Light'),
      lore: L(
        'You were never looking for the light. You were the place it came home to.',
        'तुम रोशनी को ढूँढ नहीं रहे थे। तुम वह घर थे जहाँ वह लौटकर आई।',
        'Tu light dhoondh nahi raha tha. Tu woh ghar tha jahan light wapas aayi.'
      ),
      pts: [[50, 4], [86, 32], [50, 60], [14, 32], [50, 32], [27, 13], [73, 13], [73, 51], [27, 51], [50, 24], [50, 40], [39, 32], [61, 32]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 0], [5, 6], [6, 7], [7, 8], [8, 5], [0, 6], [6, 1], [1, 7], [7, 2], [2, 8], [8, 3], [3, 5], [5, 0], [4, 9], [9, 0], [4, 11], [11, 3], [4, 10], [10, 2], [4, 12], [12, 1]]
    }
  ];

  const secrets = [
    {
      id: 'naam', glyph: '✦', title: L('The Word of Power', 'शब्द की शक्ति', 'Word of Power'),
      hint: L(
        'Four letters. The name of this very world. Type it anywhere outside an input box.',
        'चार अक्षर। इसी दुनिया का नाम। किसी इनपुट बॉक्स के बाहर कहीं भी टाइप करो।',
        'Chaare letters. Isi duniya ka naam. Kisi input box ke bahar kahin bhi type kar de.'
      ),
      desc: L(
        'Aurora trail unlocked. The sky answered when you called its name.',
        'ऑरोरा ट्रेल खुल गई। तुमने नाम पुकारा और आसमान ने जवाब दिया।',
        'Aurora trail unlock. Naam liya, aur sky ne reply kiya.'
      )
    },
    {
      id: 'retro', glyph: '▚', title: L('The 1987 Door', '1987 का दरवाज़ा', '1987 ka Door'),
      hint: L(
        'Up, up, down, down… you know the rest. The oldest cheat code still opens the oldest door.',
        'ऊपर, ऊपर, नीचे, नीचे… बाकी तुम जानते हो। सबसे पुराना कोड आज भी सबसे पुराना दरवाज़ा खोलता है।',
        'Up, up, down, down… baaki tu jaanta hai. Sabse purana code aaj bhi sabse purana door kholta hai.'
      ),
      desc: L(
        'Retro mode engaged: CRT scanlines, a VHS flicker and a chiptune glint. The past says hi.',
        'रेट्रो मोड चालू: CRT स्कैनलाइन्स, VHS की झिलमिलाहट और चिपट्यून की चमक। अतीत ने नमस्ते कहा है।',
        'Retro mode on: CRT scanlines, VHS flicker aur chiptune glint. Past ne hello bola.'
      )
    },
    {
      id: 'moksha', glyph: '❂', title: L('The Quiet Door', 'मोक्ष द्वार', 'Moksha Mode'),
      hint: L(
        'Liberation, typed in six letters, frees the garden from every shadow.',
        'छह अक्षरों में लिखा “मोक्ष” हर साये से बग़ीचे को आज़ाद कर देता है।',
        'Six letters mein likha “MOKSHA” har shadow se garden ko free kar deta hai.'
      ),
      desc: L(
        'Zen Garden unlocked. In the pause menu, switch the Hush off and simply exist among the stars. (It still counts toward the Atlas.)',
        'ज़ेन गार्डन खुल गया। पॉज़ मेन्यू में हश को बंद करो और तारों के बीच बस रहो। (यह अटलस में गिना जाएगा।)',
        'Zen Garden unlock. Pause menu mein Hush ko off karo aur bas stars ke beech exist karo. (Atlas mein count hota hai.)'
      )
    },
    {
      id: 'sun', glyph: '☀', title: L('Sunbather', 'धूप का शौक़ीन', 'Sunbather'),
      hint: L(
        'Tap the rising sun seven times, as if you were knocking to wake it.',
        'उगते सूरज को सात बार छुओ, जैसे उसे जगाने के लिए दस्तक दे रहे हो।',
        'Ugte sun ko saat baar tap kar, jaise usse jagane ke liye knocking kar raha ho.'
      ),
      desc: L(
        'The sun winked back. Solar trail unlocked — and a little vitamin D for the soul.',
        'सूरज ने आँख मारी। सोलर ट्रेल खुल गई — और आत्मा को थोड़ी विटामिन-D भी।',
        'Sun ne wink kiya. Solar trail unlock — aur soul ko thoda vitamin D bhi.'
      )
    },
    {
      id: 'star', glyph: '✧', title: L('The Star That Hid', 'छिपा हुआ तारा', 'Chhupa Hua Sitara'),
      hint: L(
        "Not every star wants to be seen. One in the hero's orbit forgot to shine — look for the shadow with a heartbeat.",
        'हर तारा दिखना नहीं चाहता। हीरो की कक्षा में एक तारा चमकना भूल गया है — धड़कन वाली परछाईं को ढूँढो।',
        'Har star dikhna nahi chahta. Hero orbit mein ek star chamakna bhool gaya — heartbeat wali shadow ko dhoondh.'
      ),
      desc: L(
        'You found the shy star. Void trail unlocked; sometimes the quietest thing is the brightest secret.',
        'तुमने शर्मीले तारे को पा लिया। वॉइड ट्रेल खुल गई; कभी-कभी सबसे ख़ामोश चीज़ ही सबसे चमकदार राज़ होती है।',
        'Shy star mil gaya. Void trail unlock; kabhi kabhi sabse quiet cheez hi sabse bright secret hoti hai.'
      )
    },
    {
      id: 'diya', glyph: '🪔', title: L('The Humble Diya', 'छोटा-सा दीया', 'Nanha Diya'),
      hint: L(
        'Scroll to the very bottom. Someone left a small lamp burning there for you.',
        'सबसे नीचे तक जाओ। किसी ने तुम्हारे लिए एक छोटा दीया जलाकर रखा है।',
        'Sabse neeche tak scroll kar. Kisi ne tere liye ek chhota diya jala ke rakha hai.'
      ),
      desc: L(
        'Even the smallest lamp can argue with the dark. The diya-room is open — and the lamp keeper never drinks alone.',
        'सबसे छोटा दीया भी अँधेरे से बहस कर सकता है। दीये का कमरा खुल गया — और दीये वाला अकेले चाय नहीं पीता।',
        'Sabse chhota diya bhi andhere se argument kar sakta hai. Diya-room khul gaya — aur diya wala akela chai nahi peeta.'
      )
    },
    {
      id: 'chai', glyph: '☕', title: L('Chai Break', 'चाय ब्रेक', 'Chai Break'),
      hint: L(
        'The lamp keeper never drinks alone. When the little diya opens its room, look for a steaming cup.',
        'दीये वाला अकेले चाय नहीं पीता। जब छोटा दीया अपना कमरा खोले, तो भाप उड़ाता एक कप ढूँढो।',
        'Diya wala akela chai nahi peeta. Jab chhota diya apna room khole, tab steam udata ek cup dhoondh.'
      ),
      desc: L(
        'Kadak, less sugar. For a moment the universe smelled like a rainy hostel evening. (No chai was harmed.)',
        'कड़क, कम शुगर। एक पल को ब्रह्मांड से बरसाती हॉस्टल की शाम जैसी महक आई। (कोई चाय नुकसान में नहीं हुई।)',
        'Kadak, less sugar. Ek second ke liye universe se rainy hostel evening ki smell aayi. (No chai was harmed.)'
      )
    },
    {
      id: 'titan', glyph: '♜', title: L('Hush Whisperer', 'शून्य-विजेता', 'Hush Whisperer'),
      hint: L(
        'Every third chapter, the dark sends something enormous. Bloom it until it forgets its own name.',
        'हर तीसरे अध्याय में अँधेरा कुछ बहुत बड़ा भेजता है। उसे तब तक ब्लूम करो जब तक वह अपना नाम भूल न जाए।',
        'Har teesre chapter mein dark kuch bahut bada bhejta hai. Bloom karke usse apna naam bhulwa de.'
      ),
      desc: L(
        'You stared down a Hush Titan and it blinked first. The void is taking notes.',
        'तुमने हश टाइटन से नज़रें मिलाईं और पहले उसने पलक झपकाई। शून्य नोट्स ले रहा है।',
        'Tu Hush Titan se takraya aur pehle usne blink kiya. Void notes le raha hai.'
      )
    },
    {
      id: 'archivist', glyph: '▤', title: L('The Room Behind the Room', 'कमरे के पीछे का कमरा', 'Room ke Peeche ka Room'),
      hint: L(
        'Version numbers are doors if you knock three times. Find the tiny version mark in the footer.',
        'संस्करण संख्या भी दरवाज़े होते हैं, अगर तीन बार दस्तक दो। फुटर में छोटा-सा संस्करण चिह्न ढूँढो।',
        'Version number bhi door hote hain, agar teen baar knock karo. Footer mein chhota version mark dhoondh.'
      ),
      desc: L(
        "The Archivist's Room opened. Every universe needs someone who remembers where the footnotes are buried.",
        'आर्किविस्ट का कमरा खुल गया। हर ब्रह्मांड को कोई ऐसा चाहिए जो याद रखे कि फ़ुटनोट कहाँ दबे हैं।',
        "Archivist's Room khul gaya. Har universe ko koi chahiye jo yaad rakhe ki footnotes kahan buried hain."
      )
    },
    {
      id: 'aaina', glyph: '◫', title: L('Mirror Realm', 'दर्पण लोक', 'Mirror Realm'),
      hint: L(
        'Aaina is the same forwards and backwards. Whisper it while the game holds its breath.',
        '“आईना” उल्टा-सीधा एक जैसा है। इसे तब फुसफुसाओ जब खेल साँस रोके हुए हो।',
        'AAINA ulta-seedha same hai. Isse tab whisper kar jab game ne saans roki ho.'
      ),
      desc: L(
        'For six seconds the world looked at itself and blushed. Everything is still fine. Probably.',
        'छह सेकंड तक दुनिया ने ख़ुद को देखा और शरमा गई। सब ठीक है। शायद।',
        'Chhe second ke liye duniya ne khud ko dekha aur blush kiya. Sab theek hai. Probably.'
      )
    },
    {
      id: 'shatabdi', glyph: '१०८', title: L('Shatabdi', 'शताब्दी', 'Shatabdi'),
      hint: L(
        'One hundred and eight is a sacred count. Gather that many motes in a single run — the quiet garden makes it kinder.',
        'एक सौ आठ एक पवित्र संख्या है। एक ही दौड़ में इतने कण बटोरो — ज़ेन गार्डन इसे आसान बना देता है।',
        '108 ek sacred count hai. Ek hi run mein itne motes gather kar — Zen Garden isse easy bana deta hai.'
      ),
      desc: L(
        '108 motes, one steady breath. A mala of light around your wrist, forever.',
        '108 कण, एक स्थिर साँस। कलाई पर रोशनी की माला, हमेशा के लिए।',
        '108 motes, ek steady breath. Wrist pe light ki mala, forever.'
      )
    },
    {
      id: 'supernova', glyph: '✹', title: L('Supernova', 'सुपरनोवा', 'Supernova'),
      hint: L(
        'Wait for the dark to crowd around you, then let one single Bloom banish five shadows at once.',
        'अँधेरे को अपने चारों ओर इकट्ठा होने दो, फिर एक ही ब्लूम से पाँच साये एक साथ मिटाओ।',
        'Dark ko apne around crowd hone de, phir ek hi Bloom se paanch shadows ko ek saath uda de.'
      ),
      desc: L(
        'Five shadows, one breath of light. For a split second you were the brightest thing in this universe.',
        'पाँच साये, रोशनी की एक साँस। एक पल के लिए तुम इस ब्रह्मांड की सबसे तेज़ चीज़ थे।',
        'Paanch shadows, light ki ek breath. Ek split second ke liye tu is universe ka sabse bright object tha.'
      )
    }
  ];

  const trails = [
    {
      id: 'classic', unlock: null,
      name: L('Ember', 'अंगारा', 'Ember'),
      desc: L('The original spark.', 'पहली चिंगारी।', 'The original spark.'),
      colors: ['#ffe7a8', '#ffd166', '#ff8a5b', '#ff5e9c', '#8b7cff', '#59e3d3']
    },
    {
      id: 'aurora', unlock: 'naam',
      name: L('Aurora', 'ऑरोरा', 'Aurora'),
      desc: L('A ribbon of northern lights, woven by saying the world’s name.', 'दुनिया का नाम पुकारने से बुना गया उत्तरी रोशनी का फीता।', 'Duniya ka naam bolke buni gayi northern lights ki ribbon.'),
      colors: ['#5ffbf1', '#59f7a6', '#b6ff6b', '#8a7dff', '#ff8fe0']
    },
    {
      id: 'solar', unlock: 'sun',
      name: L('Solar', 'सौर', 'Solar'),
      desc: L('Forged from seven knocks on the rising sun.', 'उगते सूरज पर सात दस्तकों से गढ़ी गई।', 'Ugte sun pe saat knocks se banayi gayi.'),
      colors: ['#fff3b0', '#ffd166', '#ff9f1c', '#ff6b35', '#ffb703']
    },
    {
      id: 'void', unlock: 'star',
      name: L('Void', 'शून्य', 'Void'),
      desc: L('The shy star’s gift: a ribbon of violet midnight.', 'शर्मीले तारे का तोहफ़ा: बैंगनी आधी रात का फीता।', 'Shy star ka gift: violet midnight ki ribbon.'),
      colors: ['#9d7bff', '#5b3df5', '#2a1a7a', '#c6b8ff', '#ffffff']
    }
  ];

  const chapters = [
    { en: 'First Light', hi: 'पहली किरण', hing: 'First Light, baby' },
    { en: 'The Hush Wakes', hi: 'शून्य जागता है', hing: 'Hush jag gaya' },
    { en: 'Titan’s Anthem', hi: 'टाइटन का गान', hing: 'Titan ka entry' },
    { en: 'Rivers of Ink', hi: 'स्याही की नदियाँ', hing: 'Ink ki nadiyan' },
    { en: 'Moonfall', hi: 'चंद्रपात', hing: 'Moonfall ho raha hai' },
    { en: 'The Deep Hush', hi: 'गहरा शून्य', hing: 'Deep Hush hour' },
    { en: 'A Thousand Eyes', hi: 'हज़ार आँखें', hing: 'Hazaar aankhein' },
    { en: 'The Long Night', hi: 'लंबी रात', hing: 'Long night szn' },
    { en: 'Heart of the Void', hi: 'शून्य का हृदय', hing: 'Void ka dil' },
    { en: 'Infinite Dawn', hi: 'अनंत भोर', hing: 'Infinite dawn, let’s go' },
    { en: 'The Unmaking', hi: 'विसर्जन', hing: 'Sab reset?' },
    { en: 'Noor Eternal', hi: 'शाश्वत नूर', hing: 'Noor forever' }
  ];

  const tracks = [
    {
      id: 'raag-noor', bpm: 76, scale: [62, 64, 66, 69, 71, 74, 76, 78, 81, 83],
      drone: [38, 45], chords: [[50, 57, 66, 64], [47, 54, 62, 57], [43, 50, 59, 66], [45, 52, 61, 59]],
      density: 0.52, bass: 0.5, perc: 'soft', bell: 0.22, kind: 'pluck',
      name: L('Raag Noor', 'राग नूर', 'Raag Noor'),
      sub: L('A sunrise played on starlight', 'तारों पर बजती सुबह', 'Starlight pe baji subah')
    },
    {
      id: 'hush', bpm: 62, scale: [62, 63, 66, 68, 69, 74, 75, 78, 80],
      drone: [37, 44], chords: [[49, 56, 64], [45, 52, 61], [41, 48, 57], [44, 51, 59]],
      density: 0.34, bass: 0.32, perc: 'tick', bell: 0.32, kind: 'bell',
      name: L('The Hush', 'शून्य', 'The Hush'),
      sub: L('What the dark hums when it thinks no one listens', 'अँधेरे की वह धुन जो कोई न सुने तो गुनगुनाता है', 'Dark jab sochta hai koi sun nahi raha, tab jo hum karta hai'),
    },
    {
      id: 'first-light', bpm: 92, scale: [67, 69, 71, 74, 76, 79, 81, 83, 86],
      drone: [43, 50], chords: [[43, 50, 59, 64], [40, 47, 55, 62], [48, 55, 64, 71], [50, 57, 66, 69]],
      density: 0.62, bass: 0.62, perc: 'bright', bell: 0.2, kind: 'pluck',
      name: L('First Light', 'पहली किरण', 'First Light'),
      sub: L('A bright little argument for hope', 'उम्मीद के पक्ष में एक तेज़ दलील', 'Hope ke favour mein ek bright si daleel')
    }
  ];

  const swaras = {
    en: ['Sa', 'Re', 'Ga', 'Ma', 'Pa', 'Dha', 'Ni'],
    hi: ['सा', 'रे', 'गा', 'मा', 'पा', 'धा', 'नी'],
    hing: ['Sa', 'Re', 'Ga', 'Ma', 'Pa', 'Dha', 'Ni']
  };

  window.NoorData = { constellations, secrets, trails, chapters, tracks, swaras };
})();
