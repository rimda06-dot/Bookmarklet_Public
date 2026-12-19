(()=>{
    if(window.BookmarkletPublic)return;

    const api={
        // ===== XHTML 생성 시작 =====
        createXhtml:(title,body)=>
            '<?xml version="1.0" encoding="utf-8"?>\r\n'+
            '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN"\r\n'+
            ' "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">\r\n'+
            '<html xmlns="http://www.w3.org/1999/xhtml">\r\n'+
            '<head><title>'+
            String(title).replace(/[&<>"']/g,c=>({
                '&':'&amp;',
                '<':'&lt;',
                '>':'&gt;',
                '"':'&quot;',
                "'":'&apos;'
            }[c]))+
            '</title></head>\r\n<body>\r\n'+
            body+
            '\r\n</body>\r\n</html>',
        // ===== XHTML 생성 끝 =====

        // ===== 파일 다운로드 시작 =====
        download:(name,data,type)=>{
            try{
                const u=URL.createObjectURL(
                    new Blob([data],{type})
                ),
                a=document.createElement("a");

                a.href=u;
                a.download=name;
                document.body.append(a);
                a.click();
                a.remove();

                setTimeout(()=>URL.revokeObjectURL(u),3000);
                return true;
            }catch(e){
                return false;
            }
        },
        // ===== 파일 다운로드 끝 =====

        // ===== 중앙 알림 시작 =====
        showMessage:(message,duration=2500)=>{
            let e=document.getElementById("bookmarklet-public-message");

            if(!e){
                e=document.createElement("div");
                e.id="bookmarklet-public-message";
                e.style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:2147483647;background:#222;color:white;padding:12px 20px;border-radius:8px;font-size:15px";
                document.body.append(e);
            }

            e.textContent=message;
            e.style.display="block";
            clearTimeout(e.timer);
            e.timer=setTimeout(()=>e.style.display="none",duration);
        }
        // ===== 중앙 알림 끝 =====
    };

    window.BookmarkletPublic=api;
})();
