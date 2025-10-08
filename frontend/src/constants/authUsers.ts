// This array will store user objects
export const authUsers: Array<{
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  profileImage?: string;
}> = [
  {
    firstName: 'Yakshine',
    lastName: 'Gudapati',
    email: 'yakshine@example.com',
    password: 'Test@1234',
    profileImage: '/avatar1.jpg', // served from public root
  },
];
