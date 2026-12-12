import React, { useState } from 'react';

const User = () => {

const [users, setUsers] = useState([]);

async function handleClick(e) {
e.preventDefault()

const url = 'http://127.0.0.1:8000/api/users';
try {
const response = await fetch(url, {
method: 'GET',
headers: {
'content-type': '*',
}
}
)
if(!response.ok) {
throw new Error (`Response status: ${response.status}`);
};
const result = await response.json();

//console.log(result.data);

//for (const users of result.data) {
//console.log(users)
//return users
//}

setUsers(result.data)

}
catch (error){
console.error(error.message)
}
}
    return (
        <div>
            <button onClick={handleClick}>Liste de tout les utilisateurs</button>
            {users.map((user => (
            <p key={user.key}>{user.pseudo}</p>
            )))}
            
        </div>
    );
};

export default User;