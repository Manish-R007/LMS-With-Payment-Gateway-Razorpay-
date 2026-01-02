export const getAvatarUrl = (user) => {
  if (!user) {
    return 'https://ui-avatars.com/api/?name=User&background=0ea5e9&color=fff&size=256';
  }
  
  if (user.avatar && 
      !user.avatar.includes('default-avatar') && 
      !user.avatar.includes('ui-avatars')) {
    return user.avatar;
  }
  
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0ea5e9&color=fff&size=256`;
};

export const handleImageError = (e, user) => {
  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=0ea5e9&color=fff&size=256`;
};