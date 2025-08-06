const axios = require('axios');

async function registerAndTestAvatar() {
  try {
    // Register a test user
    console.log('🔄 Registering test user...');
    const registerResponse = await axios.post('http://localhost:3000/api/auth/register', {
      name: 'Test User',
      email: 'testuser@example.com',
      password: 'Password123'
    });

    if (registerResponse.data.success) {
      console.log('✅ Registration successful');
      const token = registerResponse.data.token;

      // Test the avatar upload
      console.log('🔄 Testing avatar upload...');
      const avatarResponse = await axios.put(
        'http://localhost:3000/api/users/avatar',
        { avatar: 'file:///test/image/path.jpg' },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('✅ Avatar upload successful:', avatarResponse.data);

      // Test getting the user profile to see if avatar was saved
      const profileResponse = await axios.get(
        'http://localhost:3000/api/users/profile',
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      console.log('✅ Profile response:', {
        name: profileResponse.data.user.name,
        email: profileResponse.data.user.email,
        avatar: profileResponse.data.user.avatar
      });

    } else {
      console.log('❌ Registration failed:', registerResponse.data);
    }

  } catch (error) {
    console.log('❌ Error:', error.response?.data || error.message);
    console.log('🔍 Full error details:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      url: error.config?.url,
      method: error.config?.method
    });
  }
}

registerAndTestAvatar();
