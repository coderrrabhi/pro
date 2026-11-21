export function detectService(value: string) {
 const t=value.toLowerCase();
 const platform=/instagram|\big\b/.test(t)?'Instagram':/youtube/.test(t)?'YouTube':/tiktok/.test(t)?'TikTok':/facebook/.test(t)?'Facebook':/telegram/.test(t)?'Telegram':/twitter|\bx\b/.test(t)?'Twitter/X':/spotify/.test(t)?'Spotify':'Other';
 const category=/custom/.test(t)?'Custom':/impression|reach/.test(t)?'Reach/Impressions':/subscriber/.test(t)?'Subscribers':/follower/.test(t)?'Followers':/repost/.test(t)?'Reposts':/comment/.test(t)?'Comments':/save/.test(t)?'Saves':/share/.test(t)?'Shares':/like/.test(t)?'Likes':/view|play/.test(t)?'Views':'Custom';
 return {platform,category:`${platform} ${category}`};
}
