const axios = require('axios');

async function testAvatarAPI() {
  try {
    // First, let's check if the server is running
    const healthResponse = await axios.get('http://localhost:3000/api/health');
    console.log('✅ Server health check:', healthResponse.data);

    // Let's try to login first to get a token
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'test@example.com',
      password: 'password123'
    });

    if (loginResponse.data.success) {
      console.log('✅ Login successful');
      const token = loginResponse.data.token;

      // Now test the avatar upload
      const avatarResponse = await axios.put(
        'http://localhost:3000/api/users/avatar',
        { avatar: 'test-avatar-uri' },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('✅ Avatar upload response:', avatarResponse.data);
    } else {
      console.log('❌ Login failed:', loginResponse.data);
    }

  } catch (error) {
    console.log('❌ Error:', error.response?.data || error.message);
    if (error.response?.status === 404) {
      console.log('🔍 Route not found - checking available routes...');
    }
  }
}

testAvatarAPI();
