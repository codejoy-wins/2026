
let crazy = '<iframe width="560" height="315" src="https://www.youtube.com/embed/" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';

// const videoId = "UPL0GYs8UtM?si=veNKWYqnvpsbAFj_";
const videoId = "E-Ua4R6nJT0?si=5K9RndHisbPwX_mo";

function demon(){
    document.getElementById("viper").innerHTML=`
    <div class="vid">
        <iframe width="100%" height="315" src="https://www.youtube.com/embed/${videoId}" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
    </div>
    `
}
demon();