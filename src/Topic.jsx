import React, { useState } from 'react';

const Topic = () => {

const [topics, setTopics] = useState([]);

    async function get_topic() {
    try {
    const url = 'http://127.0.01:8000/api/topics'
    const response = await fetch (url, {
    method: 'GET',
    headers: {
    'content-type' : 'application/json',
    'accept': 'application/json',
    }
    })

    if(!response.ok) {
    throw new Error(`Response sttatus : ${response.status}`)
    }
    const result = await response.json();
    //console.log(result.data);
    setTopics(result.data);

    }
    catch(error) {
    
    console.error(error.message)}

    }
    return (
        <div>
            <button onClick={get_topic}>Liste de tout les topics</button>
            {topics.map ((topic => (
            <p>Title : {topic.title}<p> Topic{topic.content} <br /> <br /></p></p>
            )))}
        </div>
    );
};

export default Topic;

