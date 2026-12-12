/* Aether OS API client: same-origin Render backend, HttpOnly session cookie. */
window.AetherAPI = (() => {
  async function request(path, options={}) {
    const res=await fetch("/api"+path,{credentials:"same-origin",headers:{"Content-Type":"application/json",...(options.headers||{})},...options});
    let data={};try{data=await res.json()}catch{}
    if(!res.ok)throw new Error(data.error||"Request failed ("+res.status+")");
    return data;
  }
  return {
    async health(){return request("/health")},
    async me(){return request("/auth/me")},
    async signup(username,password){return request("/auth/signup",{method:"POST",body:JSON.stringify({username,password})})},
    async signin(username,password){return request("/auth/signin",{method:"POST",body:JSON.stringify({username,password})})},
    async signout(){return request("/auth/signout",{method:"POST",body:"{}"})},
    async getState(key){return request("/state/"+encodeURIComponent(key))},
    async putState(key,data){return request("/state/"+encodeURIComponent(key),{method:"PUT",body:JSON.stringify({data})})},
    async mailbox(){return request("/mail")},
    async sendMail(to,subject,body){return request("/mail",{method:"POST",body:JSON.stringify({to,subject,body})})},
    async media(){return request("/media")},
    async mediaSignature(resourceType){return request("/media/signature",{method:"POST",body:JSON.stringify({resourceType})})},
    async saveMedia(asset){return request("/media",{method:"POST",body:JSON.stringify(asset)})},
    async deleteMedia(id){return request("/media/"+encodeURIComponent(id),{method:"DELETE"})},
    async posts(){return request("/video/posts")},
    async news(){return request("/news")},
    async friends(){return request("/connect/friends")},
    async notifications(){return request("/notifications")},
    async blocks(){return request("/shield/blocks")},
    async blockUser(username){return request("/shield/blocks",{method:"POST",body:JSON.stringify({username})})},
    async unblockUser(username){return request("/shield/blocks/"+encodeURIComponent(username),{method:"DELETE"})},
    async reportUser(username,reason,details){return request("/shield/reports",{method:"POST",body:JSON.stringify({username,reason,details})})},
    async publishNews(post){return request("/news",{method:"POST",body:JSON.stringify(post)})},
    async deleteNews(id){return request("/news/"+encodeURIComponent(id),{method:"DELETE"})},
    async publishPost(assetId,caption){return request("/video/posts",{method:"POST",body:JSON.stringify({assetId,caption})})},
    async adminUsers(){return request("/admin/users")},
    async adminUser(id){return request("/admin/users/"+encodeURIComponent(id))}
  };
})();